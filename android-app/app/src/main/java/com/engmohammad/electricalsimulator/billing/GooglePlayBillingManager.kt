package com.engmohammad.electricalsimulator.billing

import android.app.Activity
import android.content.Context
import com.android.billingclient.api.AcknowledgePurchaseParams
import com.android.billingclient.api.BillingClient
import com.android.billingclient.api.BillingClientStateListener
import com.android.billingclient.api.BillingFlowParams
import com.android.billingclient.api.BillingResult
import com.android.billingclient.api.PendingPurchasesParams
import com.android.billingclient.api.ProductDetails
import com.android.billingclient.api.Purchase
import com.android.billingclient.api.PurchasesUpdatedListener
import com.android.billingclient.api.QueryProductDetailsParams
import com.android.billingclient.api.QueryPurchasesParams

/**
 * Production Google Play Billing v7 Manager for ELAPPRO PRO ($9.90 Full Version).
 *
 * Product ID in Google Play Console: "elappro_pro_full_990"
 * Supports both Google Play Subscriptions (SUBS) and One-Time Full Unlock (INAPP),
 * automatically acknowledges verified purchases, and syncs entitlement for offline use.
 */
class GooglePlayBillingManager(
    context: Context
) : PurchasesUpdatedListener {

    companion object {
        const val PRO_PRODUCT_ID = "elappro_pro_full_990"
        private const val PREFS_NAME = "elappro_google_play_billing_prefs"
        private const val KEY_PRO_UNLOCKED = "pro_unlocked"
        private const val KEY_PRICE_LABEL = "pro_price_label"
        private const val DEFAULT_PRICE_LABEL = "$9.90"
    }

    private val appContext = context.applicationContext
    private val prefs = appContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    @Volatile
    private var isConnected = false

    @Volatile
    private var proProductDetails: ProductDetails? = null

    @Volatile
    private var entitlementListener: ((unlocked: Boolean, productId: String, statusCode: String) -> Unit)? = null

    private val billingClient: BillingClient = BillingClient.newBuilder(appContext)
        .setListener(this)
        .enablePendingPurchases(
            PendingPurchasesParams.newBuilder()
                .enableOneTimeProducts()
                .enablePrepaidPlans()
                .build()
        )
        .build()

    fun setEntitlementListener(
        listener: ((unlocked: Boolean, productId: String, statusCode: String) -> Unit)?
    ) {
        entitlementListener = listener
    }

    fun isProUnlocked(): Boolean = prefs.getBoolean(KEY_PRO_UNLOCKED, false)

    fun getFormattedPrice(): String {
        val details = proProductDetails
        if (details != null) {
            val subsPrice = details.subscriptionOfferDetails
                ?.firstOrNull()
                ?.pricingPhases
                ?.pricingPhaseList
                ?.firstOrNull()
                ?.formattedPrice
            val inAppPrice = details.oneTimePurchaseOfferDetails?.formattedPrice
            val resolved = subsPrice ?: inAppPrice
            if (!resolved.isNullOrBlank()) {
                prefs.edit().putString(KEY_PRICE_LABEL, resolved).apply()
                return resolved
            }
        }
        return prefs.getString(KEY_PRICE_LABEL, DEFAULT_PRICE_LABEL) ?: DEFAULT_PRICE_LABEL
    }

    fun startConnection(onConnected: (() -> Unit)? = null) {
        if (billingClient.isReady) {
            isConnected = true
            queryProProductDetails()
            queryActivePurchases()
            onConnected?.invoke()
            return
        }

        billingClient.startConnection(object : BillingClientStateListener {
            override fun onBillingSetupFinished(billingResult: BillingResult) {
                if (billingResult.responseCode == BillingClient.BillingResponseCode.OK) {
                    isConnected = true
                    queryProProductDetails()
                    queryActivePurchases()
                    onConnected?.invoke()
                } else {
                    isConnected = false
                }
            }

            override fun onBillingServiceDisconnected() {
                isConnected = false
            }
        })
    }

    fun queryProProductDetails(productId: String = PRO_PRODUCT_ID, onLoaded: ((ProductDetails?) -> Unit)? = null) {
        if (!billingClient.isReady) {
            onLoaded?.invoke(null)
            return
        }

        // 1. Try Google Play Subscription (SUBS) first
        val subsParams = QueryProductDetailsParams.newBuilder()
            .setProductList(
                listOf(
                    QueryProductDetailsParams.Product.newBuilder()
                        .setProductId(productId)
                        .setProductType(BillingClient.ProductType.SUBS)
                        .build()
                )
            )
            .build()

        billingClient.queryProductDetailsAsync(subsParams) { subsResult, subsList ->
            val subsDetails = if (subsResult.responseCode == BillingClient.BillingResponseCode.OK) {
                subsList.firstOrNull()
            } else {
                null
            }

            if (subsDetails != null) {
                proProductDetails = subsDetails
                getFormattedPrice()
                onLoaded?.invoke(subsDetails)
                return@queryProductDetailsAsync
            }

            // 2. Fallback to Google Play One-Time Purchase (INAPP)
            val inAppParams = QueryProductDetailsParams.newBuilder()
                .setProductList(
                    listOf(
                        QueryProductDetailsParams.Product.newBuilder()
                            .setProductId(productId)
                            .setProductType(BillingClient.ProductType.INAPP)
                            .build()
                    )
                )
                .build()

            billingClient.queryProductDetailsAsync(inAppParams) { inAppResult, inAppList ->
                val inAppDetails = if (inAppResult.responseCode == BillingClient.BillingResponseCode.OK) {
                    inAppList.firstOrNull()
                } else {
                    null
                }
                if (inAppDetails != null) {
                    proProductDetails = inAppDetails
                    getFormattedPrice()
                }
                onLoaded?.invoke(inAppDetails)
            }
        }
    }

    fun launchPurchaseFlow(activity: Activity, productId: String = PRO_PRODUCT_ID): Boolean {
        val safeSku = if (productId == PRO_PRODUCT_ID) productId else PRO_PRODUCT_ID

        if (!billingClient.isReady) {
            startConnection {
                queryProProductDetails(safeSku) { details ->
                    if (details != null) {
                        launchBillingSheet(activity, details)
                    } else {
                        entitlementListener?.invoke(isProUnlocked(), safeSku, "PLAY_STORE_UNAVAILABLE")
                    }
                }
            }
            return true
        }

        val cached = proProductDetails
        if (cached != null && cached.productId == safeSku) {
            return launchBillingSheet(activity, cached)
        }

        queryProProductDetails(safeSku) { details ->
            if (details != null) {
                launchBillingSheet(activity, details)
            } else {
                entitlementListener?.invoke(isProUnlocked(), safeSku, "PRODUCT_NOT_FOUND")
            }
        }
        return true
    }

    private fun launchBillingSheet(activity: Activity, details: ProductDetails): Boolean {
        val productParamsBuilder = BillingFlowParams.ProductDetailsParams.newBuilder()
            .setProductDetails(details)

        val offerToken = details.subscriptionOfferDetails?.firstOrNull()?.offerToken
        if (!offerToken.isNullOrBlank()) {
            productParamsBuilder.setOfferToken(offerToken)
        }

        val flowParams = BillingFlowParams.newBuilder()
            .setProductDetailsParamsList(listOf(productParamsBuilder.build()))
            .build()

        val result = billingClient.launchBillingFlow(activity, flowParams)
        if (result.responseCode != BillingClient.BillingResponseCode.OK) {
            entitlementListener?.invoke(isProUnlocked(), details.productId, "LAUNCH_FAILED_${result.responseCode}")
            return false
        }
        return true
    }

    fun queryActivePurchases(notifyIfNone: Boolean = false) {
        if (!billingClient.isReady) {
            startConnection()
            return
        }

        val subsParams = QueryPurchasesParams.newBuilder()
            .setProductType(BillingClient.ProductType.SUBS)
            .build()
        val inAppParams = QueryPurchasesParams.newBuilder()
            .setProductType(BillingClient.ProductType.INAPP)
            .build()

        billingClient.queryPurchasesAsync(subsParams) { subsResult, subsPurchases ->
            val subsValid = subsResult.responseCode == BillingClient.BillingResponseCode.OK &&
                handleVerifiedPurchases(subsPurchases)

            billingClient.queryPurchasesAsync(inAppParams) { inAppResult, inAppPurchases ->
                val inAppValid = inAppResult.responseCode == BillingClient.BillingResponseCode.OK &&
                    handleVerifiedPurchases(inAppPurchases)

                val unlocked = subsValid || inAppValid
                if (subsResult.responseCode == BillingClient.BillingResponseCode.OK &&
                    inAppResult.responseCode == BillingClient.BillingResponseCode.OK
                ) {
                    setProUnlocked(unlocked)
                    if (unlocked) {
                        entitlementListener?.invoke(true, PRO_PRODUCT_ID, "RESTORED")
                    } else if (notifyIfNone) {
                        entitlementListener?.invoke(false, PRO_PRODUCT_ID, "NO_ACTIVE_PURCHASE")
                    }
                }
            }
        }
    }

    override fun onPurchasesUpdated(billingResult: BillingResult, purchases: MutableList<Purchase>?) {
        when (billingResult.responseCode) {
            BillingClient.BillingResponseCode.OK -> {
                if (!purchases.isNullOrEmpty()) {
                    val unlocked = handleVerifiedPurchases(purchases)
                    if (unlocked) {
                        setProUnlocked(true)
                        entitlementListener?.invoke(true, PRO_PRODUCT_ID, "PURCHASED")
                    }
                }
            }
            BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED -> {
                queryActivePurchases()
            }
            BillingClient.BillingResponseCode.USER_CANCELED -> {
                entitlementListener?.invoke(isProUnlocked(), PRO_PRODUCT_ID, "CANCELED")
            }
            else -> {
                entitlementListener?.invoke(
                    isProUnlocked(),
                    PRO_PRODUCT_ID,
                    "ERROR_${billingResult.responseCode}"
                )
            }
        }
    }

    private fun handleVerifiedPurchases(purchases: List<Purchase>): Boolean {
        var hasValidPro = false
        for (purchase in purchases) {
            if (!purchase.products.contains(PRO_PRODUCT_ID)) continue
            if (purchase.purchaseState == Purchase.PurchaseState.PURCHASED) {
                hasValidPro = true
                if (!purchase.isAcknowledged) {
                    val ackParams = AcknowledgePurchaseParams.newBuilder()
                        .setPurchaseToken(purchase.purchaseToken)
                        .build()
                    billingClient.acknowledgePurchase(ackParams) { /* acknowledged on Google Play */ }
                }
            }
        }
        return hasValidPro
    }

    private fun setProUnlocked(unlocked: Boolean) {
        prefs.edit().putBoolean(KEY_PRO_UNLOCKED, unlocked).apply()
    }

    fun endConnection() {
        isConnected = false
        if (billingClient.isReady) {
            billingClient.endConnection()
        }
    }
}
