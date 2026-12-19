/* eslint-disable */
// @ts-nocheck
import {
  HttpResponse,
  http
} from 'msw';
import type {
  HttpResponseResolver,
  PathParams,
  RequestHandlerOptions
} from 'msw';

import {
  getAcceptLoyaltyTapResponseMock,
  getAcceptStaffPrivacyResponseMock,
  getAcceptTransferResponseMock,
  getActivatePaymentMethodResponseMock,
  getActivateResponseMock,
  getAddCashMovementResponseMock,
  getAddRoundResponseMock,
  getAdoptResponseMock,
  getAdvancesResponseMock,
  getAnalyticsOrdersResponseMock,
  getAnswerSwapResponseMock,
  getApplyRulesResponseMock,
  getApprovePurchaseOrderResponseMock,
  getArchiveCatalogItemResponseMock,
  getAskSwapResponseMock,
  getAttendanceCorrectionsAuditResponseMock,
  getAttendanceSummaryResponseMock,
  getAuthApproverResponseMock,
  getAuthzKeysResponseMock,
  getBillFromOrdersResponseMock,
  getBookingAvailabilityResponseMock,
  getBookingBranchesResponseMock,
  getBookingInfoResponseMock,
  getBookingSlotsResponseMock,
  getBookingStatsResponseMock,
  getBranchAddonSalesResponseMock,
  getBranchBookingQrResponseMock,
  getBranchChannelBreakdownResponseMock,
  getBranchCombinedItemSalesResponseMock,
  getBranchConsumptionResponseMock,
  getBranchDeliverySalesResponseMock,
  getBranchInventoryValuationResponseMock,
  getBranchLowStockResponseMock,
  getBranchLoyaltyQrResponseMock,
  getBranchMaterialCostTrendResponseMock,
  getBranchPayoutRowsResponseMock,
  getBranchPayoutsResponseMock,
  getBranchPeopleResponseMock,
  getBranchPoLeadTimeResponseMock,
  getBranchPosMetricsResponseMock,
  getBranchQrResponseMock,
  getBranchSalesPeakDaysResponseMock,
  getBranchSalesPeakHoursResponseMock,
  getBranchSalesResponseMock,
  getBranchSalesTimeseriesResponseMock,
  getBranchShrinkageResponseMock,
  getBranchStockResponseMock,
  getBranchSupplierSpendResponseMock,
  getBranchTellerStatsResponseMock,
  getBranchTillSessionsResponseMock,
  getBranchWaiterStatsResponseMock,
  getBranchWasteReportResponseMock,
  getBulkMenuResponseMock,
  getBulkReviewFlagsResponseMock,
  getBundlesReportResponseMock,
  getCancelBookingResponseMock,
  getCancelDeliveryOrderResponseMock,
  getCancelLoyaltyBroadcastResponseMock,
  getCancelProductionOrderResponseMock,
  getCancelPublicBookingResponseMock,
  getCancelPurchaseOrderResponseMock,
  getCancelStockTransferResponseMock,
  getCancelStocktakeResponseMock,
  getCancelSupplierDocResponseMock,
  getCancelSupplierPaymentResponseMock,
  getCancelSwapResponseMock,
  getCancelTransferResponseMock,
  getCatalogSyncResponseMock,
  getChatResponseMock,
  getCheckInResponseMock,
  getCheckOutResponseMock,
  getClaimOpenShiftResponseMock,
  getClearCategoryImageResponseMock,
  getClosePreviewResponseMock,
  getClosePurchaseOrderShortResponseMock,
  getCloseRequestResponseMock,
  getCloseShiftResponseMock,
  getCloseTillResponseMock,
  getCloseTransferResponseMock,
  getComboEconomicsResponseMock,
  getComboMixResponseMock,
  getCompleteBookingResponseMock,
  getCompleteOnboardingResponseMock,
  getCompleteProductionOrderResponseMock,
  getCompleteUploadResponseMock,
  getCorrectRecordResponseMock,
  getCountLoyaltyBroadcastAudienceResponseMock,
  getCreateAccountResponseMock,
  getCreateAdjustmentResponseMock,
  getCreateAdvanceAdminResponseMock,
  getCreateAssignmentResponseMock,
  getCreateBaseResponseMock,
  getCreateBookingResponseMock,
  getCreateBranchResponseMock,
  getCreateCatalogItemResponseMock,
  getCreateCategoryResponseMock,
  getCreateChoiceResponseMock,
  getCreateCodeResponseMock,
  getCreateCombinedCategoryResponseMock,
  getCreateComboResponseMock,
  getCreateCredentialResponseMock,
  getCreateCustomerResponseMock,
  getCreateDealResponseMock,
  getCreateDecisionResponseMock,
  getCreateDeliveryOrderResponseMock,
  getCreateDepartmentResponseMock,
  getCreateDiscountResponseMock,
  getCreateDocumentResponseMock,
  getCreateEmployeeResponseMock,
  getCreateFloorTableResponseMock,
  getCreateFloorTransferResponseMock,
  getCreateGroupResponseMock,
  getCreateIngredientCategoryResponseMock,
  getCreateJournalEntryResponseMock,
  getCreateLoyaltyBroadcastResponseMock,
  getCreateLoyaltyTapStandResponseMock,
  getCreateManualRecordResponseMock,
  getCreateMarketingLinkResponseMock,
  getCreateMenuItemResponseMock,
  getCreateMyAdvanceResponseMock,
  getCreateMyRequestResponseMock,
  getCreateOpenTicketResponseMock,
  getCreateOptionResponseMock,
  getCreateOrderResponseMock,
  getCreateOrgResponseMock,
  getCreatePaymentMethodResponseMock,
  getCreatePaymentTermResponseMock,
  getCreatePeriodResponseMock,
  getCreatePriceLineResponseMock,
  getCreateProductionBomResponseMock,
  getCreateProductionBomVersionResponseMock,
  getCreateProductionOrderResponseMock,
  getCreatePublicBookingResponseMock,
  getCreatePurchaseOrderResponseMock,
  getCreateRefundResponseMock,
  getCreateRequestAdminResponseMock,
  getCreateReturnResponseMock,
  getCreateRoleResponseMock,
  getCreateRuleResponseMock,
  getCreateSectionResponseMock,
  getCreateSpotViewResponseMock,
  getCreateStationResponseMock,
  getCreateStocktakeResponseMock,
  getCreateSupplierDocResponseMock,
  getCreateSupplierPaymentResponseMock,
  getCreateSupplierResponseMock,
  getCreateTableResponseMock,
  getCreateTransferResponseMock,
  getCreateUserResponseMock,
  getCreateWasteResponseMock,
  getCreateWorkShiftResponseMock,
  getCreateZoneResponseMock,
  getCurrentResponseMock,
  getDeactivatePaymentMethodResponseMock,
  getDecideAdjustmentResponseMock,
  getDecideClaimResponseMock,
  getDecideCoverResponseMock,
  getDecideHolidayResponseMock,
  getDecideOvertimeResponseMock,
  getDecideRequestResponseMock,
  getDeclineTransferResponseMock,
  getDeductionOverridesAuditResponseMock,
  getDeleteBranchDoseStopsResponseMock,
  getDeleteLoyaltyTapStandResponseMock,
  getDeleteMenuItemDoseStopsResponseMock,
  getDeleteRecipeLinkResponseMock,
  getDeliveryOrderQrResponseMock,
  getDeliveryQuoteResponseMock,
  getDeviceSessionResponseMock,
  getDeviceSnapshotResponseMock,
  getDisciplineReportResponseMock,
  getDiscountsAuditResponseMock,
  getDispatchTransferResponseMock,
  getDuplicateItemResponseMock,
  getEndOrgAddonResponseMock,
  getExplainResponseMock,
  getExportGeneralLedgerResponseMock,
  getExportJournalResponseMock,
  getExportOrdersResponseMock,
  getFairnessAuditsResponseMock,
  getFairnessResponseMock,
  getFeedResponseMock,
  getFinalizeDeliveryOrderResponseMock,
  getFinalizeStocktakeResponseMock,
  getForceCloseShiftResponseMock,
  getForceCloseTillResponseMock,
  getFulfillTransferResponseMock,
  getGeneratePeriodResponseMock,
  getGetAccountMappingResponseMock,
  getGetAccountingSettingsResponseMock,
  getGetAttendanceSettingsResponseMock,
  getGetAvailabilityResponseMock,
  getGetBaseResponseMock,
  getGetBaseUsageResponseMock,
  getGetBookingResponseMock,
  getGetBookingSettingsResponseMock,
  getGetBranchResponseMock,
  getGetBranchSettingsResponseMock,
  getGetCatalogItemUsageResponseMock,
  getGetCategoryImageArtResponseMock,
  getGetChoiceResponseMock,
  getGetComboResponseMock,
  getGetConversationResponseMock,
  getGetCoverageResponseMock,
  getGetCurrentShiftResponseMock,
  getGetCurrentTillResponseMock,
  getGetCustomerResponseMock,
  getGetDeliveryOrderResponseMock,
  getGetDocMatchResponseMock,
  getGetEffectiveResponseMock,
  getGetEmployeeResponseMock,
  getGetFactoryTodayResponseMock,
  getGetGroupUsageResponseMock,
  getGetInventorySettingsResponseMock,
  getGetItemCostResponseMock,
  getGetJobResponseMock,
  getGetJournalEntryResponseMock,
  getGetLinksPageResponseMock,
  getGetLoyaltyAnalyticsResponseMock,
  getGetLoyaltyBehaviorResponseMock,
  getGetLoyaltyBroadcastResponseMock,
  getGetLoyaltyCampaignEffectivenessResponseMock,
  getGetLoyaltyCardDesignResponseMock,
  getGetLoyaltyEarningItemsResponseMock,
  getGetLoyaltyGoogleObjectResponseMock,
  getGetLoyaltyLiabilityTrendResponseMock,
  getGetLoyaltyMemberResponseMock,
  getGetLoyaltyMemberWalletResponseMock,
  getGetLoyaltyRewardItemsResponseMock,
  getGetLoyaltySettingsResponseMock,
  getGetLoyaltyStatsResponseMock,
  getGetLoyaltyTapSettingsResponseMock,
  getGetLoyaltyTracksResponseMock,
  getGetLoyaltyWalletStatusResponseMock,
  getGetMarginTargetsResponseMock,
  getGetMenuDisplayResponseMock,
  getGetMenuItemDosesResponseMock,
  getGetMenuItemResponseMock,
  getGetMenuLintResponseMock,
  getGetMyAuthzResponseMock,
  getGetMyPermissionsResponseMock,
  getGetOnboardingResponseMock,
  getGetOpenBillsNoticeResponseMock,
  getGetOpenTicketResponseMock,
  getGetOrderResponseMock,
  getGetOrgModulesResponseMock,
  getGetOrgPlanResponseMock,
  getGetOrgResponseMock,
  getGetPayablesAgingResponseMock,
  getGetPayablesDueResponseMock,
  getGetPayablesLedgerResponseMock,
  getGetPermissionMatrixResponseMock,
  getGetPlanResponseMock,
  getGetPolicyResponseMock,
  getGetProductionBomResponseMock,
  getGetProductionLabelsResponseMock,
  getGetProductionOrderResponseMock,
  getGetProductionPlanResponseMock,
  getGetPublicBookingResponseMock,
  getGetPurchaseOrderResponseMock,
  getGetPurchasePriceResponseMock,
  getGetPurchasingSettingsResponseMock,
  getGetReadinessResponseMock,
  getGetRecipeBookResponseMock,
  getGetRecipeLinkResponseMock,
  getGetRefundResponseMock,
  getGetRolePermissionsResponseMock,
  getGetRoutingModeResponseMock,
  getGetScheduledDayResponseMock,
  getGetSessionResponseMock,
  getGetSettingsResponseMock,
  getGetShiftReportResponseMock,
  getGetShiftResponseMock,
  getGetStaffPoolSettingsResponseMock,
  getGetStaffPoolTodayResponseMock,
  getGetStockAgeResponseMock,
  getGetStocktakeResponseMock,
  getGetStudioResponseMock,
  getGetSupplierDocResponseMock,
  getGetSupplierPaymentResponseMock,
  getGetSupplierStatementResponseMock,
  getGetTillReportResponseMock,
  getGetTillResponseMock,
  getGetTransferResponseMock,
  getGetUserPermissionsResponseMock,
  getGetUserResponseMock,
  getGuestOrderHistoryResponseMock,
  getGuestPastLocationsResponseMock,
  getHideCombinedCategoryResponseMock,
  getHoldSupplierDocResponseMock,
  getIgnoreLoyaltyTapResponseMock,
  getInTransitResponseMock,
  getInternalChargesResponseMock,
  getLabourVsSalesResponseMock,
  getLegacyAddShiftCashMovementResponseMock,
  getLegacyListTillEntitiesResponseMock,
  getLinkableUsersResponseMock,
  getListAccountsResponseMock,
  getListAddonCatalogResponseMock,
  getListAddonCostsResponseMock,
  getListAddonIngredientsResponseMock,
  getListAddonItemsResponseMock,
  getListAddonSlotsResponseMock,
  getListAdjustmentsResponseMock,
  getListAdvancesResponseMock,
  getListAssignmentsResponseMock,
  getListAttendanceFlagsResponseMock,
  getListAttendanceResponseMock,
  getListAuditResponseMock,
  getListBasesResponseMock,
  getListBonusesResponseMock,
  getListBookingsResponseMock,
  getListBranchAddonOverridesResponseMock,
  getListBranchDoseStopsResponseMock,
  getListBranchMenuOverridesResponseMock,
  getListBranchRulesResponseMock,
  getListBranchStockResponseMock,
  getListBranchesResponseMock,
  getListCashMovementsResponseMock,
  getListCatalogResponseMock,
  getListCategoriesResponseMock,
  getListCategoryImagesResponseMock,
  getListChannelAddonOverridesResponseMock,
  getListChannelOverridesResponseMock,
  getListChoiceTemplatesResponseMock,
  getListChoicesResponseMock,
  getListClientVersionsResponseMock,
  getListCodesResponseMock,
  getListCombinedCategoriesResponseMock,
  getListCombosResponseMock,
  getListConversationsResponseMock,
  getListCredentialsResponseMock,
  getListCustomerAddressesResponseMock,
  getListCustomerBookingsResponseMock,
  getListCustomersResponseMock,
  getListDealsResponseMock,
  getListDecisionsResponseMock,
  getListDeductionsResponseMock,
  getListDeliveryOrdersResponseMock,
  getListDepartmentsResponseMock,
  getListDevicesResponseMock,
  getListDiagRequestsResponseMock,
  getListDiscountsResponseMock,
  getListDocumentsResponseMock,
  getListDosePresetsResponseMock,
  getListDrinkRecipesResponseMock,
  getListDumpsResponseMock,
  getListEmployeesResponseMock,
  getListExpenseAdvancesResponseMock,
  getListFlagsResponseMock,
  getListFloorTablesResponseMock,
  getListFloorTransfersResponseMock,
  getListGroupsResponseMock,
  getListIngredientCategoriesResponseMock,
  getListJournalEntriesResponseMock,
  getListLoyaltyBroadcastsResponseMock,
  getListLoyaltyMembersResponseMock,
  getListMarketingLinksResponseMock,
  getListMenuCatalogResponseMock,
  getListMenuItemsResponseMock,
  getListMovementsResponseMock,
  getListOpenShiftsResponseMock,
  getListOpenTicketsResponseMock,
  getListOpenTillsResponseMock,
  getListOptionalFieldsResponseMock,
  getListOrderRefundsResponseMock,
  getListOrdersResponseMock,
  getListOrgPurchaseOrdersResponseMock,
  getListOrgsResponseMock,
  getListPaymentMethodsResponseMock,
  getListPaymentTermsResponseMock,
  getListPayslipsResponseMock,
  getListPeriodsResponseMock,
  getListPoReceiptsResponseMock,
  getListPriceLinesResponseMock,
  getListProductionBomsResponseMock,
  getListProductionLocationsResponseMock,
  getListProductionOrdersResponseMock,
  getListProductionProductsResponseMock,
  getListPurchaseLastPricesResponseMock,
  getListPurchaseOrderAlternativesResponseMock,
  getListPurchaseOrdersResponseMock,
  getListPurchaseReturnsResponseMock,
  getListRecipeStepsResponseMock,
  getListReleasesResponseMock,
  getListRequestsResponseMock,
  getListRolesResponseMock,
  getListRoutesResponseMock,
  getListRulesResponseMock,
  getListSectionsResponseMock,
  getListSessionsResponseMock,
  getListShiftsResponseMock,
  getListSkuCostsResponseMock,
  getListSpotViewsResponseMock,
  getListStaffDrinksResponseMock,
  getListStationsResponseMock,
  getListStepPresetsResponseMock,
  getListStocktakesResponseMock,
  getListSupplierBalancesResponseMock,
  getListSupplierDocsResponseMock,
  getListSupplierPaymentsResponseMock,
  getListSuppliersResponseMock,
  getListSwapsResponseMock,
  getListTablesResponseMock,
  getListTargetsResponseMock,
  getListTemplatesResponseMock,
  getListTillRefundsResponseMock,
  getListTillsResponseMock,
  getListTimezonesResponseMock,
  getListTransferDifferenceReviewsResponseMock,
  getListTransfersResponseMock,
  getListUnpostedDocumentsResponseMock,
  getListUserBranchesResponseMock,
  getListUsersResponseMock,
  getListVersionsResponseMock,
  getListWasteResponseMock,
  getListWorkShiftsResponseMock,
  getListZonesResponseMock,
  getLogExpenseAdvanceResponseMock,
  getLoginResponseMock,
  getLoyaltyAdjustResponseMock,
  getLoyaltyAdjustmentsAuditResponseMock,
  getLoyaltyAwardResponseMock,
  getLoyaltyCardOrdersResponseMock,
  getLoyaltyCardResponseMock,
  getLoyaltyCardTapLinkResponseMock,
  getLoyaltyCounterBirthdayGiftResponseMock,
  getLoyaltyCounterRedeemResponseMock,
  getLoyaltyCounterStampResponseMock,
  getLoyaltyJoinInfoResponseMock,
  getLoyaltyJoinResponseMock,
  getLoyaltyLookupResponseMock,
  getLoyaltyTapLinkResponseMock,
  getLoyaltyTapStandQrResponseMock,
  getLoyaltyTapStandResponseMock,
  getManualDeductionsAuditResponseMock,
  getMarginWatchResponseMock,
  getMarkPaidResponseMock,
  getMeResponseMock,
  getMenuMarginLedgerResponseMock,
  getMergeCustomerResponseMock,
  getMintCredentialResponseMock,
  getMoveShiftResponseMock,
  getMoveTicketTableResponseMock,
  getMyAdjustmentsResponseMock,
  getMyAdvancesResponseMock,
  getMyAttendanceResponseMock,
  getMyContextResponseMock,
  getMyCoverableResponseMock,
  getMyEstimateResponseMock,
  getMyExpenseAdvancesResponseMock,
  getMyLeaveBalancesResponseMock,
  getMyNotificationsResponseMock,
  getMyPayslipsResponseMock,
  getMyRequestsResponseMock,
  getMyRosterResponseMock,
  getMyScheduleResponseMock,
  getMyTodayResponseMock,
  getNoShowBookingResponseMock,
  getOfflineAuthBundleResponseMock,
  getOpenCoverResponseMock,
  getOpenRequestResponseMock,
  getOpenShiftResponseMock,
  getOpenTillResponseMock,
  getOrderFlowLiveResponseMock,
  getOrderFlowOrderStepsResponseMock,
  getOrderFlowSpeedReportResponseMock,
  getOrderFlowTapResponseMock,
  getOrderFlowTrackResponseMock,
  getOrderNowCombineResponseMock,
  getOrderNowContextResponseMock,
  getOrderNowReplaceIdentityResponseMock,
  getOrgBookingQrResponseMock,
  getOrgBranchComparisonResponseMock,
  getOrgConsumptionResponseMock,
  getOrgInventoryValuationResponseMock,
  getOrgLinksQrResponseMock,
  getOrgLowStockResponseMock,
  getOrgLoyaltyQrResponseMock,
  getOrgMaterialCostTrendResponseMock,
  getOrgPoLeadTimeResponseMock,
  getOrgQrResponseMock,
  getOrgShrinkageResponseMock,
  getOrgSupplierSpendResponseMock,
  getOrgTaxReportResponseMock,
  getOrgWasteReportResponseMock,
  getOtpRequestResponseMock,
  getOtpVerifyResponseMock,
  getOverrideDeductionResponseMock,
  getPatchBaseResponseMock,
  getPatchBranchResponseMock,
  getPatchGroupResponseMock,
  getPatchOptionResponseMock,
  getPatchRuleResponseMock,
  getPayrollHistoryResponseMock,
  getPingResponseMock,
  getPostJournalEntryResponseMock,
  getPostOpenShiftResponseMock,
  getPostSupplierDocResponseMock,
  getPostSupplierPaymentResponseMock,
  getPreferenceLogResponseMock,
  getPreviewChoiceResponseMock,
  getPreviewLoyaltyBirthdayMessageResponseMock,
  getPreviewLoyaltyCardDesignResponseMock,
  getPreviewMenuItemResponseMock,
  getPreviewPeriodResponseMock,
  getPreviewProductionOrderResponseMock,
  getPreviewRecipeResponseMock,
  getPriceOverridesResponseMock,
  getProductionReportConsumptionResponseMock,
  getProductionReportCostTrendResponseMock,
  getProductionReportOutputResponseMock,
  getProductionReportVarianceResponseMock,
  getProductionReportYieldResponseMock,
  getProvisionOrgResponseMock,
  getPublicBranchCartQuoteResponseMock,
  getPublicBranchesResponseMock,
  getPublicGeocodeResponseMock,
  getPublicLoyaltyCardHeroResponseMock,
  getPublicMenuDisplayResponseMock,
  getPublicMenuResponseMock,
  getPublicOrgBrandResponseMock,
  getPublicOrgFaviconResponseMock,
  getPublicOrgLinksResponseMock,
  getPublicTableCartQuoteResponseMock,
  getPublicTableMenuResponseMock,
  getPublicTableOrderResponseMock,
  getPublicTableResponseMock,
  getPublishLoyaltyCardDesignResponseMock,
  getPullResponseMock,
  getPunchForResponseMock,
  getPutAccountMappingResponseMock,
  getPutAccountingSettingsResponseMock,
  getPutActiveTillResponseMock,
  getPutAttendanceSettingsResponseMock,
  getPutBaseLinesResponseMock,
  getPutBookingSettingsResponseMock,
  getPutBranchAvailabilityResponseMock,
  getPutBranchDoseStopsResponseMock,
  getPutBranchSettingsResponseMock,
  getPutChoiceResponseMock,
  getPutChunkResponseMock,
  getPutDayResponseMock,
  getPutDeviceAvailabilityResponseMock,
  getPutDocAllocationsResponseMock,
  getPutEmployeeResponseMock,
  getPutItemOptionsResponseMock,
  getPutLinksPageResponseMock,
  getPutLoyaltyCardDesignResponseMock,
  getPutLoyaltyCardEndorsementResponseMock,
  getPutLoyaltyEarningItemsResponseMock,
  getPutLoyaltyRewardItemsResponseMock,
  getPutLoyaltySettingsResponseMock,
  getPutLoyaltyTapSettingsResponseMock,
  getPutLoyaltyTracksResponseMock,
  getPutMarginTargetResponseMock,
  getPutMenuDisplayResponseMock,
  getPutMenuItemDoseResponseMock,
  getPutMenuItemDoseStopsResponseMock,
  getPutModifierGroupAmountResponseMock,
  getPutModifierGroupsResponseMock,
  getPutOptionRecipeResponseMock,
  getPutOrgAddonResponseMock,
  getPutOverrideResponseMock,
  getPutPaymentAllocationsResponseMock,
  getPutPriceOverrideResponseMock,
  getPutPurchasingSettingsResponseMock,
  getPutRecipeStepsResponseMock,
  getPutSettingsResponseMock,
  getPutSizeBaseResponseMock,
  getPutSizeRecipeResponseMock,
  getPutSizesResponseMock,
  getPutStaffPoolSettingsResponseMock,
  getPutTimesResponseMock,
  getPutUserAvailabilityResponseMock,
  getQueryLoyaltyMembersResponseMock,
  getReassignExpenseAdvanceResponseMock,
  getReceivePurchaseOrderResponseMock,
  getReceiveTransferResponseMock,
  getRecordAdvanceResponseMock,
  getRecordStaffDrinkResponseMock,
  getRecordWasteResponseMock,
  getRefreshLoyaltyGooglePassResponseMock,
  getRefundsAuditResponseMock,
  getRegisterDeviceResponseMock,
  getRegisterReleaseResponseMock,
  getRejectPurchaseOrderResponseMock,
  getRenameRoleResponseMock,
  getRenderPdfResponseMock,
  getRenewLoyaltyTapStandResponseMock,
  getReorderCategoriesResponseMock,
  getReorderCombinedCategoriesResponseMock,
  getReorderSuggestionsResponseMock,
  getReplayBatchResponseMock,
  getReplenishmentResponseMock,
  getReportBalanceSheetResponseMock,
  getReportGeneralLedgerResponseMock,
  getReportInputVatResponseMock,
  getReportMatchExceptionsResponseMock,
  getReportOpenPosResponseMock,
  getReportPpvResponseMock,
  getReportProfitLossResponseMock,
  getReportPurchasesResponseMock,
  getReportSupplierPerformanceResponseMock,
  getReportTrialBalanceResponseMock,
  getReportVatSummaryResponseMock,
  getRepricingResponseMock,
  getResetCredentialSeenResponseMock,
  getResetDayResponseMock,
  getResolveBranchResponseMock,
  getResolveFlagResponseMock,
  getResolveTransferDifferenceResponseMock,
  getReverseJournalEntryResponseMock,
  getReverseSupplierDocResponseMock,
  getReverseSupplierPaymentResponseMock,
  getReviewAdvanceResponseMock,
  getReviewFlagResponseMock,
  getRevokeCodeResponseMock,
  getRevokeOrgSessionsResponseMock,
  getRevokeReleaseResponseMock,
  getRevokeSessionResponseMock,
  getRevokeUserSessionsResponseMock,
  getRosterResponseMock,
  getRotateCredentialResponseMock,
  getRunAccountingPosterResponseMock,
  getRunMetricsQueryResponseMock,
  getSaveLayoutResponseMock,
  getSavePlanResponseMock,
  getScheduleSupplierPaymentsResponseMock,
  getSchemaResponseMock,
  getSeatBookingResponseMock,
  getSendCartResponseMock,
  getSendPurchaseOrderResponseMock,
  getSetAcceptingResponseMock,
  getSetAssignmentsResponseMock,
  getSetCategoryImageResponseMock,
  getSetOverrideResponseMock,
  getSetParLevelsResponseMock,
  getSetPeriodStatusResponseMock,
  getSetPolicyResponseMock,
  getSetPrepTimeResponseMock,
  getSetRoleGrantResponseMock,
  getSetRoutingModeResponseMock,
  getSetStatusResponseMock,
  getSetTicketCustomerResponseMock,
  getSettleOpenTicketResponseMock,
  getShiftDeductionsResponseMock,
  getShiftSummaryResponseMock,
  getShowCombinedCategoryResponseMock,
  getSignupOtpResponseMock,
  getSignupResponseMock,
  getSignupVerifyResponseMock,
  getStaffOtpRequestResponseMock,
  getStaffOtpVerifyResponseMock,
  getStaffTokenRefreshResponseMock,
  getStartProductionOrderResponseMock,
  getStartUploadResponseMock,
  getStopAdjustmentResponseMock,
  getSubmitPurchaseOrderResponseMock,
  getSuggestPinResponseMock,
  getSuggestionsResponseMock,
  getSummarizeStaffDrinksResponseMock,
  getTableHistoryResponseMock,
  getTableQrResponseMock,
  getTeamPresenceResponseMock,
  getTillDeductionsResponseMock,
  getTillPunchResponseMock,
  getTillSummaryResponseMock,
  getTrackDeliveryOrderResponseMock,
  getTransferDifferencesResponseMock,
  getTransferLocationsResponseMock,
  getUnarchiveCatalogItemResponseMock,
  getUnpublishLoyaltyCardDesignResponseMock,
  getUnwaiveDeductionResponseMock,
  getUpdateAccountResponseMock,
  getUpdateBookingResponseMock,
  getUpdateBranchResponseMock,
  getUpdateCatalogItemResponseMock,
  getUpdateCategoryResponseMock,
  getUpdateCombinedCategoryResponseMock,
  getUpdateComboResponseMock,
  getUpdateCustomerResponseMock,
  getUpdateDealResponseMock,
  getUpdateDepartmentResponseMock,
  getUpdateDeviceResponseMock,
  getUpdateDiscountResponseMock,
  getUpdateFloorTableResponseMock,
  getUpdateIngredientCategoryResponseMock,
  getUpdateInventorySettingsResponseMock,
  getUpdateJournalEntryResponseMock,
  getUpdateLoyaltyTapStandResponseMock,
  getUpdateMenuItemResponseMock,
  getUpdateOrgResponseMock,
  getUpdatePaymentMethodResponseMock,
  getUpdatePaymentTermResponseMock,
  getUpdatePriceLineResponseMock,
  getUpdateProductionBomResponseMock,
  getUpdateProductionItemResponseMock,
  getUpdateProductionOrderResponseMock,
  getUpdatePublicBookingResponseMock,
  getUpdatePurchaseOrderResponseMock,
  getUpdateSectionResponseMock,
  getUpdateStationResponseMock,
  getUpdateSupplierDocResponseMock,
  getUpdateSupplierResponseMock,
  getUpdateTransferResponseMock,
  getUpdateUserResponseMock,
  getUpdateWorkShiftResponseMock,
  getUpdateZoneResponseMock,
  getUploadCategoryImageResponseMock,
  getUploadMenuItemImageResponseMock,
  getUploadOrgCardImageResponseMock,
  getUploadOrgLogoResponseMock,
  getUploadStatusResponseMock,
  getUpsertItemsResponseMock,
  getUpsertRolePermissionResponseMock,
  getUpsertSizeResponseMock,
  getUpsertUserPermissionResponseMock,
  getUserAccessResponseMock,
  getVarianceReportResponseMock,
  getVoidOpenTicketResponseMock,
  getVoidOrderResponseMock,
  getVoidProductionOrderResponseMock,
  getVoidTicketLineResponseMock,
  getVoidsAuditResponseMock,
  getWaiveDeductionResponseMock,
  getWaiversAuditResponseMock,
  getWhatsappLogoutResponseMock,
  getWhatsappPairResponseMock,
  getWhatsappPauseResponseMock,
  getWhatsappStatusResponseMock,
  getWithdrawClaimResponseMock
} from './api.faker';

import type {
  AcceptTransferRequest,
  AcceptingInput,
  Account,
  AccountMapping,
  AccountingSettings,
  ActivateDeviceRequest,
  ActivateDeviceResponse,
  ActivationCode,
  ActiveTillRequest,
  AddRoundRequest,
  AddonCost,
  AddonIngredient,
  AddonItem,
  AddonRequest,
  AddonSalesRow,
  AddonSlot,
  AdjustRequest,
  Adjustment,
  AdvancesReport,
  AgingReport,
  AiChatRequest,
  AiChatResponse,
  AllowList,
  AnalyticsResponse,
  ApplyPackagingRulesResult,
  ApprovePurchaseOrderRequest,
  ApproverRequest,
  ApproverResponse,
  ArchiveIngredientRequest,
  AskSwap,
  AssetJobView,
  AssignBranchRequest,
  AttendanceFlag,
  AttendanceRecord,
  AttendanceSettings,
  AttendanceSummary,
  AudienceCount,
  AudienceRequest,
  AuditReport,
  AuditRow,
  AuthPermissionsResponse,
  AuthzPublicKey,
  AvailabilityResponse,
  AwardRequest,
  AwardResult,
  BalanceSheet,
  BillFromOrders,
  BirthdayPreview,
  BookingSettings,
  BookingStats,
  BookingView,
  Branch,
  BranchAddonOverride,
  BranchAddonOverrideInput,
  BranchDeliverySettings,
  BranchDoseStops,
  BranchMenuOverride,
  BranchMenuOverrideInput,
  BranchPerson,
  BranchPlanView,
  BranchRules,
  BranchSalesReport,
  BranchSettingsInput,
  BranchStockReport,
  BranchStockRow,
  BranchTable,
  Broadcast,
  BroadcastInput,
  BroadcastsPage,
  BulkMenuRequest,
  BulkMenuResponse,
  BulkReviewRequest,
  BulkReviewResult,
  BundlesReport,
  CampaignEffectiveness,
  CancelBookingRequest,
  CancelInput,
  CancelProductionRequest,
  CancelPurchaseOrderRequest,
  CardDesignView,
  CardPreferences,
  CardPreviewRequest,
  CardView,
  CartQuote,
  CartSent,
  CashMovement,
  CashMovementRequest,
  CatalogSyncResponse,
  Category,
  CategoryImageCatalog,
  CategoryRouteInput,
  ChannelAddonOverride,
  ChannelAddonOverrideInput,
  ChannelBreakdownRow,
  ChannelMenuOverride,
  ChannelOverride,
  ChannelOverrideInput,
  CheckInRequest,
  CheckOutRequest,
  ChoiceDoc,
  ChoicePreview,
  ChoiceSummary,
  ClaimDecision,
  ClearTableRequest,
  ClientSeen,
  ClosePurchaseOrderShortRequest,
  CloseShiftResponse,
  CloseTillPreview,
  CloseTillRequest,
  CloseTillResponse,
  CloseTransferRequest,
  CombinedCategory,
  CombinedItemSalesRow,
  Combo,
  ComboEconomics,
  ComboEconomicsRequest,
  ComboMix,
  ComboSettings,
  ComboSettingsWrite,
  ComboWrite,
  CompleteProductionRequest,
  ComputedPayslip,
  ConsumptionReportRow,
  ConsumptionRow,
  ConversationDetail,
  ConversationList,
  CorrectRecordRequest,
  CostTrendReportRow,
  CounterGiftRequest,
  CounterGiftResult,
  CounterRedeemRequest,
  CounterResult,
  CounterStampRequest,
  CoverableShift,
  CoverageView,
  CreateAccount,
  CreateActivationCodeRequest,
  CreateAddonItemRequest,
  CreateAddonSlotRequest,
  CreateAdvanceRequest,
  CreateAssignmentRequest,
  CreateBomRequest,
  CreateBomVersionRequest,
  CreateBookingRequest,
  CreateBranchRequest,
  CreateCatalogItemRequest,
  CreateCategoryRequest,
  CreateChoiceRequest,
  CreateCombinedCategoryRequest,
  CreateCredentialRequest,
  CreateCustomerRequest,
  CreateDecisionRequest,
  CreateDiscountRequest,
  CreateDocumentRequest,
  CreateEmployeeRequest,
  CreateFloorTableRequest,
  CreateFloorTransferRequest,
  CreateGroupRequest,
  CreateIngredientCategoryRequest,
  CreateJournalEntry,
  CreateMarketingLinkRequest,
  CreateMenuItemRequest,
  CreateOpenTicketRequest,
  CreateOptionRequest,
  CreateOptionalFieldRequest,
  CreateOrderRequest,
  CreateOrgMultipart,
  CreatePackagingRuleRequest,
  CreatePaymentMethodRequest,
  CreatePeriodRequest,
  CreatePriceLineRequest,
  CreateProductionOrderRequest,
  CreatePurchaseOrderRequest,
  CreateRecipeBaseRequest,
  CreateRefundRequest,
  CreateReturnRequest,
  CreateRoleRequest,
  CreateSectionRequest,
  CreateStaffRequest,
  CreateStationRequest,
  CreateStocktakeRequest,
  CreateSupplierDoc,
  CreateSupplierPayment,
  CreateSupplierRequest,
  CreateTableRequest,
  CreateTransferRequest,
  CreateUserRequest,
  CreateUserResponse,
  CreateWasteRequest,
  CredentialSummary,
  CredentialWithSecret,
  CrmMembersPage,
  CurrentPayroll,
  Customer,
  CustomerAddress,
  CustomerDetail,
  DayView,
  DealBranchWrite,
  DealRule,
  DealWrite,
  Decide,
  DecidePay,
  DecideRoster,
  DecideSuggestion,
  DecisionOut,
  DeductionLogRow,
  DeliveryMenu,
  DeliveryOrder,
  DeliveryOrderInput,
  DeliverySalesReport,
  DeliveryTracking,
  DeliveryZone,
  Department,
  Device,
  DeviceCredential,
  DeviceSnapshot200,
  DiagDumpList,
  DiagRelease,
  DiagReleaseList,
  DiagRequest,
  DiagRequestList,
  DiagTargets,
  DisciplineReport,
  Discount,
  DispatchTransferRequest,
  DocMatch,
  DosePreset,
  DoseStopsInput,
  DrinkRecipe,
  DueSchedule,
  EarningItemList,
  Employee,
  ExpenseAdvance,
  Explanation,
  ExportResponse,
  FactoryToday,
  FairnessAudit,
  FairnessView,
  FinalizeInput,
  FinalizeResponse,
  FloorSection,
  FloorTable,
  FlowLive,
  FlowOrderSteps,
  FlowSpeedReport,
  FlowTapBody,
  FlowTapResponse,
  FlowTrack,
  ForceCloseRequest,
  FulfillTransferRequest,
  GeneralLedger,
  GoodsReceipt,
  GoogleObjectDump,
  GoogleRefreshReport,
  GroupAmount,
  GroupOptionOut,
  GroupOut,
  GroupUsageItem,
  GuestSavedLocation,
  HoldRequest,
  HoldTableRequest,
  HolidayDecision,
  HolidayView,
  InTransitReport,
  IngredientCategory,
  IngredientUsage,
  InputVatRow,
  InternalChargeRow,
  InventoryValuationReport,
  ItemDose,
  ItemDoseInput,
  ItemOptionOut,
  ItemRouteInput,
  ItemSize,
  JoinInfo,
  JoinInput,
  JoinResult,
  JournalEntry,
  JournalEntryPage,
  JournalExportRow,
  KitchenStation,
  KitchenTicketView,
  LabourDay,
  LastPrice,
  LeaveBalance,
  LedgerExportRow,
  LedgerRow,
  LegacyTill,
  LiabilityTrend,
  LinkableUser,
  LinksPageInput,
  LinksPageSettings,
  LintIssue,
  LoginRequest,
  LoginResponse,
  LookupRequest,
  LowStockRow,
  LoyaltyAnalytics,
  LoyaltyBehavior,
  LoyaltySettings,
  ManualRecordRequest,
  MarginLedgerReport,
  MarginTargets,
  MarginWatch,
  MarkPaid,
  MarketingLink,
  MatchExceptions,
  MaterialCostTrendRow,
  McpBody,
  MeResponse,
  MealLinkWrite,
  MemberDetail,
  MemberView,
  MemberWallet,
  MembersPage,
  MembersQueryRequest,
  MenuDisplayInput,
  MenuDisplaySettings,
  MenuItem,
  MenuItemFull,
  MergeCustomerRequest,
  MetricsQueryRequest,
  MetricsQueryResponse,
  MoveShiftRequest,
  MoveTicketTableRequest,
  MoveView,
  MyAttendanceToday,
  MyAuthz,
  MyRosterView,
  NewAdjustment,
  NewExpenseAdvance,
  OfflineAuthBundle,
  OnboardingStatus,
  OpenBillsNotice,
  OpenCover,
  OpenPoRow,
  OpenRequest,
  OpenShift,
  OpenShiftRequest,
  OpenTicketView,
  OpenTillRequest,
  OptionRecipeLineInput,
  OptionalField,
  Order,
  OrderFull,
  OrderHistorySummary,
  OrderNowContext,
  OrderRefunds,
  Org,
  OrgComparisonReport,
  OrgIngredient,
  OrgInventorySettings,
  OrgModules,
  OrgPaymentMethod,
  OrgTemplate,
  OtpRequestInput,
  OtpRequestResponse,
  OtpVerifyInput,
  OtpVerifyResponse,
  OutputReportRow,
  OverrideDeductionRequest,
  PackagingRuleOut,
  PaginatedAddonItems,
  PaginatedCombos,
  PaginatedMenuItems,
  PaginatedOrders,
  PaginatedShifts,
  PaginatedTills,
  PastOrders,
  PatchGroupRequest,
  PatchOptionRequest,
  PatchPackagingRuleRequest,
  PatchRecipeBaseRequest,
  PauseInput,
  PayEstimate,
  PaymentMethodAvailability,
  PaymentTerm,
  PaymentTermInput,
  PayoutRow,
  PayoutsReport,
  PayrollAdjustment,
  PayrollHistoryRow,
  PayrollPeriod,
  Payslip,
  PeakDayPoint,
  PeakHourPoint,
  PeriodStatusRequest,
  Permission,
  PermissionMatrix,
  PinSuggestion,
  PingRequest,
  PingResult,
  Place,
  PlanState,
  PlanVersionView,
  PoLeadTimeReport,
  PolicyEntry,
  PosMetricsReport,
  PostDocRequest,
  PostJournalEntry,
  PostNowRequest,
  PostOpenShift,
  PostPaymentRequest,
  PosterRunResult,
  PpvRow,
  PreferenceChange,
  Preferences,
  PrepTimeInput,
  PreviewIngredient,
  PreviewRecipeRequest,
  PreviewRequest,
  PreviewResponse,
  PriceOverrideOut,
  PriceOverrideRequest,
  PriceQuote,
  PrintDoc,
  PrivacyAccepted,
  ProductionBom,
  ProductionCompleted,
  ProductionLocation,
  ProductionOrder,
  ProductionPlanRow,
  ProductionPreview,
  ProductionProduct,
  ProfitLoss,
  ProvisionOrgRequest,
  ProvisionedOrg,
  PublicBookingBranch,
  PublicBookingChange,
  PublicBookingInfo,
  PublicBookingInput,
  PublicBookingView,
  PublicBranch,
  PublicBrand,
  PublicCartQuoteRequest,
  PublicLinksPage,
  PublicMenuDisplay,
  PublicSlots,
  PublicTable,
  PublicTableBill,
  PublishWeek,
  PullRequest,
  PullResponse,
  PunchFor,
  PurchaseOrder,
  PurchaseOrderFull,
  PurchaseReportRow,
  PurchasingSettings,
  PushToken,
  PutAccountMapping,
  PutAllocations,
  PutAllowedAddonsRequest,
  PutAttendanceSettingsRequest,
  PutCardDesign,
  PutCardEndorsement,
  PutChunk200,
  PutCoverage,
  PutDayRequest,
  PutEarningItems,
  PutEmployeeRequest,
  PutItemOptionsRequest,
  PutModifierGroupsRequest,
  PutOverrideRequest,
  PutRecipeBaseLinesRequest,
  PutRecipeRequest,
  PutRecipeStepsRequest,
  PutRewardItems,
  PutSizeBaseRequest,
  PutSizesRequest,
  PutTargetRequest,
  PutTimesRequest,
  PutTracks,
  QrResponse,
  QuoteResponse,
  ReadNotifications,
  Readiness,
  ReassignExpenseAdvance,
  ReceivePurchaseOrderRequest,
  ReceiveTransferRequest,
  RecipeBaseOut,
  RecipeBaseSaveResult,
  RecipeBaseUsage,
  RecipeBook,
  RecipeCostResult,
  RecipeLinkInfo,
  RecipeStep,
  RecipeStepPreset,
  RecordAdvance,
  RecordStaffDrinkRequest,
  RecordWasteRequest,
  RefundFull,
  RefundIssued,
  RegisterDeviceRequest,
  RegisterPushDevice,
  RegisterRelease,
  RegisteredRelease,
  RegistryInfo,
  RejectPurchaseOrderRequest,
  ReleaseTableRequest,
  RenameConversationRequest,
  RenameRoleRequest,
  ReorderCategoriesRequest,
  ReorderCombinedCategoriesRequest,
  ReorderSuggestion,
  ReplaceIdentityRequest,
  ReplaceIdentityResponse,
  ReplayBatchRequest,
  ReplayBatchResponse,
  ReplayFlag,
  ReplenishmentRow,
  RepricingReport,
  RequestDecision,
  ResolveBranchRequest,
  ResolveBranchResponse,
  ResolveDifferenceRequest,
  ResolveFlag,
  ResolvedShift,
  ReverseDocResult,
  ReverseJournalEntry,
  ReverseRequest,
  ReviewAdvance,
  ReviewedOut,
  RevokeOrgRequest,
  RevokeRequest,
  RevokeResponse,
  RewardCatalogue,
  RewardsStats,
  RolePermission,
  RoleView,
  RosterView,
  RoutingModeResponse,
  SalaryAdvance,
  SaveLayoutRequest,
  SavePlanRequest,
  ScanResult,
  ScheduleAssignment,
  ScheduleOverride,
  SchedulePayments,
  ScheduledDay,
  SeatBookingRequest,
  SendCartRequest,
  SendPurchaseOrderRequest,
  SessionPage,
  SessionRow,
  SessionTokenResponse,
  SetAssignmentsRequest,
  SetCategoryImageRequest,
  SetGrantRequest,
  SetOverrideRequest,
  SetParRequest,
  SetRoutingModeRequest,
  SetTicketCustomerRequest,
  SetTicketCustomerResponse,
  SettleOpenTicketRequest,
  Shift,
  ShiftPreFill,
  ShiftReportResponse,
  ShiftSummary,
  ShrinkageRow,
  SignupOtpRequest,
  SignupOtpResponse,
  SignupRequest,
  SignupResponse,
  SignupVerifyRequest,
  SignupVerifyResponse,
  SizeBaseResult,
  SizeCostOut,
  SkuCost,
  SpotViewRequest,
  StaffContext,
  StaffDocument,
  StaffDrink,
  StaffDrinksSummary,
  StaffNotification,
  StaffOtpRequest,
  StaffOtpSent,
  StaffOtpVerify,
  StaffPoolSettings,
  StaffPoolToday,
  StaffRequest,
  StaffSession,
  StaffTokenRefresh,
  StartUpload,
  StationRoutes,
  StatusInput,
  StockAgeRow,
  StockMovement,
  StockTransfer,
  Stocktake,
  StocktakeFull,
  StopAdjustment,
  StudioAggregate,
  SubmitPurchaseOrderRequest,
  Suggestion,
  Supplier,
  SupplierBalances,
  SupplierDocFull,
  SupplierDocPage,
  SupplierPayment,
  SupplierPaymentPage,
  SupplierPerformanceRow,
  SupplierPriceLine,
  SupplierSpendRow,
  SupplierStatement,
  Swap,
  SwapTablesRequest,
  TableHistory,
  TableOrderRequest,
  TapAnswer,
  TapLinkInput,
  TapLinkResult,
  TapSettings,
  TapSettingsInput,
  TapStandInfo,
  TapStandInput,
  TapStandPatch,
  TaxReport,
  TeamPresence,
  TellerStats,
  TemplateOffer,
  Till,
  TillPreFill,
  TillPunch,
  TillPunchResult,
  TillRefunds,
  TillReportResponse,
  TillSessionRow,
  TillSpotView,
  TimeseriesPoint,
  TopUpRequest,
  TracksView,
  TransferDifference,
  TransferDifferenceRow,
  TransferLocation,
  TransferView,
  TransfersSyncResponse,
  TrialBalance,
  UnpostedDocument,
  UnregisterPushDevice,
  UpdateAccount,
  UpdateAccountingSettings,
  UpdateAddonItemRequest,
  UpdateAddonSlotRequest,
  UpdateBomRequest,
  UpdateBookingRequest,
  UpdateBranchRequest,
  UpdateCatalogItemRequest,
  UpdateCategoryRequest,
  UpdateCombinedCategoryRequest,
  UpdateCustomerRequest,
  UpdateDeviceRequest,
  UpdateDiscountRequest,
  UpdateFloorTableRequest,
  UpdateIngredientCategoryRequest,
  UpdateInventorySettingsRequest,
  UpdateJournalEntry,
  UpdateMenuItemRequest,
  UpdateOptionalFieldRequest,
  UpdateOrgRequest,
  UpdatePaymentMethodRequest,
  UpdatePriceLineRequest,
  UpdateProductionItemRequest,
  UpdateProductionOrderRequest,
  UpdatePurchaseOrderRequest,
  UpdatePurchasingSettings,
  UpdateSectionRequest,
  UpdateStationRequest,
  UpdateSupplierDoc,
  UpdateSupplierRequest,
  UpdateTransferRequest,
  UpdateUserRequest,
  UploadCardImageMultipart,
  UploadDone,
  UploadImageMultipart,
  UploadLogoMultipart,
  UploadProgress,
  UploadResponse,
  UploadStarted,
  UpsertAddonIngredientRequest,
  UpsertAddonOverrideRequest,
  UpsertDepartmentRequest,
  UpsertDrinkRecipeRequest,
  UpsertItemsRequest,
  UpsertPermissionRequest,
  UpsertRolePermissionRequest,
  UpsertSizeRequest,
  UpsertWorkShiftRequest,
  UserAccess,
  UserBranch,
  UserPublic,
  VarianceReport,
  VarianceReportRow,
  VatSummary,
  VoidOpenTicketRequest,
  VoidOrderRequest,
  VoidProductionRequest,
  WaiterStatsReport,
  WaiveDeductionRequest,
  WalletStatus,
  WasteRecorded,
  WasteReportRow,
  WhatsappStatus,
  WorkShift,
  YieldReportRow,
  ZoneInput
} from './models';

export { getUpdateAccountResponseMock, getGetJournalEntryResponseMock, getUpdateJournalEntryResponseMock, getPostJournalEntryResponseMock, getReverseJournalEntryResponseMock, getListAccountsResponseMock, getCreateAccountResponseMock, getListJournalEntriesResponseMock, getCreateJournalEntryResponseMock, getExportGeneralLedgerResponseMock, getExportJournalResponseMock, getGetAccountMappingResponseMock, getPutAccountMappingResponseMock, getRunAccountingPosterResponseMock, getReportBalanceSheetResponseMock, getReportGeneralLedgerResponseMock, getReportProfitLossResponseMock, getReportTrialBalanceResponseMock, getReportVatSummaryResponseMock, getGetAccountingSettingsResponseMock, getPutAccountingSettingsResponseMock, getListUnpostedDocumentsResponseMock, getListAddonItemsResponseMock, getListAddonCatalogResponseMock, getListDumpsResponseMock, getListReleasesResponseMock, getRevokeReleaseResponseMock, getListDiagRequestsResponseMock, getOpenRequestResponseMock, getCloseRequestResponseMock, getListTargetsResponseMock, getRevokeOrgSessionsResponseMock, getListSessionsResponseMock, getGetSessionResponseMock, getRevokeSessionResponseMock, getRevokeUserSessionsResponseMock, getChatResponseMock, getListConversationsResponseMock, getGetConversationResponseMock, getGetJobResponseMock, getActivateResponseMock, getAuthApproverResponseMock, getAuthzKeysResponseMock, getDeviceSessionResponseMock, getLoginResponseMock, getMeResponseMock, getGetMyPermissionsResponseMock, getResolveBranchResponseMock, getAdoptResponseMock, getStaffOtpRequestResponseMock, getStaffOtpVerifyResponseMock, getStaffTokenRefreshResponseMock, getExplainResponseMock, getListFlagsResponseMock, getBulkReviewFlagsResponseMock, getReviewFlagResponseMock, getGetMyAuthzResponseMock, getGetPolicyResponseMock, getSetPolicyResponseMock, getListRolesResponseMock, getCreateRoleResponseMock, getRenameRoleResponseMock, getSetRoleGrantResponseMock, getUserAccessResponseMock, getSetAssignmentsResponseMock, getSetOverrideResponseMock, getListBookingsResponseMock, getCreateBookingResponseMock, getBookingAvailabilityResponseMock, getGetBookingSettingsResponseMock, getPutBookingSettingsResponseMock, getBookingStatsResponseMock, getGetBookingResponseMock, getUpdateBookingResponseMock, getCancelBookingResponseMock, getCompleteBookingResponseMock, getNoShowBookingResponseMock, getSeatBookingResponseMock, getListBranchAddonOverridesResponseMock, getListBranchDoseStopsResponseMock, getPutBranchDoseStopsResponseMock, getDeleteBranchDoseStopsResponseMock, getListBranchMenuOverridesResponseMock, getGetPlanResponseMock, getSavePlanResponseMock, getListVersionsResponseMock, getListBranchesResponseMock, getCreateBranchResponseMock, getGetBranchResponseMock, getUpdateBranchResponseMock, getPatchBranchResponseMock, getBranchBookingQrResponseMock, getBranchLoyaltyQrResponseMock, getBranchQrResponseMock, getListTablesResponseMock, getCreateTableResponseMock, getTableQrResponseMock, getCatalogSyncResponseMock, getListCategoriesResponseMock, getCreateCategoryResponseMock, getReorderCategoriesResponseMock, getUpdateCategoryResponseMock, getSetCategoryImageResponseMock, getClearCategoryImageResponseMock, getListCategoryImagesResponseMock, getGetCategoryImageArtResponseMock, getListChoiceTemplatesResponseMock, getListChoicesResponseMock, getCreateChoiceResponseMock, getPreviewChoiceResponseMock, getGetChoiceResponseMock, getPutChoiceResponseMock, getListCombinedCategoriesResponseMock, getCreateCombinedCategoryResponseMock, getReorderCombinedCategoriesResponseMock, getUpdateCombinedCategoryResponseMock, getHideCombinedCategoryResponseMock, getShowCombinedCategoryResponseMock, getListCombosResponseMock, getCreateComboResponseMock, getComboEconomicsResponseMock, getGetComboResponseMock, getUpdateComboResponseMock, getListAddonCostsResponseMock, getListMenuCatalogResponseMock, getListSkuCostsResponseMock, getListCustomersResponseMock, getCreateCustomerResponseMock, getGetCustomerResponseMock, getUpdateCustomerResponseMock, getListCustomerAddressesResponseMock, getListCustomerBookingsResponseMock, getMergeCustomerResponseMock, getListDealsResponseMock, getCreateDealResponseMock, getUpdateDealResponseMock, getListDeliveryOrdersResponseMock, getGetDeliveryOrderResponseMock, getCancelDeliveryOrderResponseMock, getFinalizeDeliveryOrderResponseMock, getSetPrepTimeResponseMock, getDeliveryOrderQrResponseMock, getSetStatusResponseMock, getSetAcceptingResponseMock, getListChannelAddonOverridesResponseMock, getListChannelOverridesResponseMock, getGetBranchSettingsResponseMock, getPutBranchSettingsResponseMock, getListZonesResponseMock, getCreateZoneResponseMock, getUpdateZoneResponseMock, getListDevicesResponseMock, getListCodesResponseMock, getCreateCodeResponseMock, getRevokeCodeResponseMock, getListClientVersionsResponseMock, getDeviceSnapshotResponseMock, getMintCredentialResponseMock, getRegisterDeviceResponseMock, getUpdateDeviceResponseMock, getResetCredentialSeenResponseMock, getStartUploadResponseMock, getUploadStatusResponseMock, getPutChunkResponseMock, getCompleteUploadResponseMock, getListDiscountsResponseMock, getCreateDiscountResponseMock, getUpdateDiscountResponseMock, getListDosePresetsResponseMock, getRenderPdfResponseMock, getSaveLayoutResponseMock, getListSectionsResponseMock, getCreateSectionResponseMock, getUpdateSectionResponseMock, getListFloorTablesResponseMock, getCreateFloorTableResponseMock, getUpdateFloorTableResponseMock, getTableHistoryResponseMock, getListFloorTransfersResponseMock, getCreateFloorTransferResponseMock, getCancelTransferResponseMock, getFulfillTransferResponseMock, getMarginWatchResponseMock, getMenuMarginLedgerResponseMock, getRepricingResponseMock, getListDecisionsResponseMock, getCreateDecisionResponseMock, getGetMarginTargetsResponseMock, getPutMarginTargetResponseMock, getAnalyticsOrdersResponseMock, getListCredentialsResponseMock, getCreateCredentialResponseMock, getRotateCredentialResponseMock, getRegisterReleaseResponseMock, getListMovementsResponseMock, getListBranchStockResponseMock, getSetParLevelsResponseMock, getListTransfersResponseMock, getListWasteResponseMock, getCreateWasteResponseMock, getListCatalogResponseMock, getCreateCatalogItemResponseMock, getUpdateCatalogItemResponseMock, getArchiveCatalogItemResponseMock, getUnarchiveCatalogItemResponseMock, getGetCatalogItemUsageResponseMock, getListIngredientCategoriesResponseMock, getCreateIngredientCategoryResponseMock, getUpdateIngredientCategoryResponseMock, getInTransitResponseMock, getInternalChargesResponseMock, getGetInventorySettingsResponseMock, getUpdateInventorySettingsResponseMock, getListTransferDifferenceReviewsResponseMock, getTransferDifferencesResponseMock, getTransferLocationsResponseMock, getResolveTransferDifferenceResponseMock, getCreateTransferResponseMock, getGetTransferResponseMock, getUpdateTransferResponseMock, getAcceptTransferResponseMock, getCancelStockTransferResponseMock, getCloseTransferResponseMock, getDeclineTransferResponseMock, getDispatchTransferResponseMock, getReceiveTransferResponseMock, getReplenishmentResponseMock, getRecordWasteResponseMock, getSendCartResponseMock, getFeedResponseMock, getListRoutesResponseMock, getGetRoutingModeResponseMock, getSetRoutingModeResponseMock, getListStationsResponseMock, getCreateStationResponseMock, getUpdateStationResponseMock, getLoyaltyAdjustResponseMock, getGetLoyaltyAnalyticsResponseMock, getLoyaltyAwardResponseMock, getGetLoyaltyBehaviorResponseMock, getPreviewLoyaltyBirthdayMessageResponseMock, getListLoyaltyBroadcastsResponseMock, getCreateLoyaltyBroadcastResponseMock, getCountLoyaltyBroadcastAudienceResponseMock, getGetLoyaltyBroadcastResponseMock, getCancelLoyaltyBroadcastResponseMock, getGetLoyaltyCampaignEffectivenessResponseMock, getGetLoyaltyCardDesignResponseMock, getPutLoyaltyCardDesignResponseMock, getPutLoyaltyCardEndorsementResponseMock, getPreviewLoyaltyCardDesignResponseMock, getPublishLoyaltyCardDesignResponseMock, getUnpublishLoyaltyCardDesignResponseMock, getLoyaltyCounterBirthdayGiftResponseMock, getLoyaltyCounterRedeemResponseMock, getLoyaltyCounterStampResponseMock, getGetLoyaltyEarningItemsResponseMock, getPutLoyaltyEarningItemsResponseMock, getGetLoyaltyLiabilityTrendResponseMock, getLoyaltyLookupResponseMock, getListLoyaltyMembersResponseMock, getQueryLoyaltyMembersResponseMock, getGetLoyaltyMemberResponseMock, getGetLoyaltyGoogleObjectResponseMock, getRefreshLoyaltyGooglePassResponseMock, getGetLoyaltyMemberWalletResponseMock, getGetLoyaltyRewardItemsResponseMock, getPutLoyaltyRewardItemsResponseMock, getGetLoyaltySettingsResponseMock, getPutLoyaltySettingsResponseMock, getGetLoyaltyStatsResponseMock, getGetLoyaltyTapSettingsResponseMock, getPutLoyaltyTapSettingsResponseMock, getCreateLoyaltyTapStandResponseMock, getDeleteLoyaltyTapStandResponseMock, getUpdateLoyaltyTapStandResponseMock, getRenewLoyaltyTapStandResponseMock, getLoyaltyTapStandQrResponseMock, getAcceptLoyaltyTapResponseMock, getIgnoreLoyaltyTapResponseMock, getGetLoyaltyTracksResponseMock, getPutLoyaltyTracksResponseMock, getGetLoyaltyWalletStatusResponseMock, getPutSizeBaseResponseMock, getPutSizeRecipeResponseMock, getListMenuItemsResponseMock, getCreateMenuItemResponseMock, getGetMenuItemResponseMock, getUpdateMenuItemResponseMock, getListAddonSlotsResponseMock, getGetItemCostResponseMock, getGetMenuItemDosesResponseMock, getPutMenuItemDoseResponseMock, getPutMenuItemDoseStopsResponseMock, getDeleteMenuItemDoseStopsResponseMock, getDuplicateItemResponseMock, getPutModifierGroupsResponseMock, getListOptionalFieldsResponseMock, getPutItemOptionsResponseMock, getPreviewMenuItemResponseMock, getGetRecipeLinkResponseMock, getDeleteRecipeLinkResponseMock, getPutSizesResponseMock, getUpsertSizeResponseMock, getGetStudioResponseMock, getPutPriceOverrideResponseMock, getBulkMenuResponseMock, getGetMenuLintResponseMock, getRunMetricsQueryResponseMock, getSchemaResponseMock, getListGroupsResponseMock, getCreateGroupResponseMock, getPatchGroupResponseMock, getPutModifierGroupAmountResponseMock, getCreateOptionResponseMock, getGetGroupUsageResponseMock, getPatchOptionResponseMock, getPutOptionRecipeResponseMock, getListOpenTicketsResponseMock, getCreateOpenTicketResponseMock, getGetOpenTicketResponseMock, getSetTicketCustomerResponseMock, getVoidTicketLineResponseMock, getAddRoundResponseMock, getSettleOpenTicketResponseMock, getMoveTicketTableResponseMock, getVoidOpenTicketResponseMock, getOrderFlowTapResponseMock, getOrderFlowLiveResponseMock, getOrderFlowOrderStepsResponseMock, getListOrdersResponseMock, getCreateOrderResponseMock, getExportOrdersResponseMock, getPreviewRecipeResponseMock, getGetOrderResponseMock, getVoidOrderResponseMock, getListOrgsResponseMock, getCreateOrgResponseMock, getProvisionOrgResponseMock, getListTemplatesResponseMock, getGetOrgResponseMock, getUpdateOrgResponseMock, getPutOrgAddonResponseMock, getEndOrgAddonResponseMock, getOrgBookingQrResponseMock, getUploadOrgCardImageResponseMock, getGetLinksPageResponseMock, getPutLinksPageResponseMock, getGetMenuDisplayResponseMock, getPutMenuDisplayResponseMock, getOrgLinksQrResponseMock, getUploadOrgLogoResponseMock, getOrgLoyaltyQrResponseMock, getGetOrgModulesResponseMock, getOfflineAuthBundleResponseMock, getGetOnboardingResponseMock, getCompleteOnboardingResponseMock, getGetOrgPlanResponseMock, getPutActiveTillResponseMock, getOrgQrResponseMock, getGetReadinessResponseMock, getListRulesResponseMock, getCreateRuleResponseMock, getApplyRulesResponseMock, getPatchRuleResponseMock, getListPaymentMethodsResponseMock, getCreatePaymentMethodResponseMock, getGetAvailabilityResponseMock, getPutBranchAvailabilityResponseMock, getPutDeviceAvailabilityResponseMock, getPutUserAvailabilityResponseMock, getGetEffectiveResponseMock, getUpdatePaymentMethodResponseMock, getActivatePaymentMethodResponseMock, getDeactivatePaymentMethodResponseMock, getGetPermissionMatrixResponseMock, getGetRolePermissionsResponseMock, getUpsertRolePermissionResponseMock, getGetUserPermissionsResponseMock, getUpsertUserPermissionResponseMock, getGetProductionBomResponseMock, getUpdateProductionBomResponseMock, getCreateProductionBomVersionResponseMock, getListProductionOrdersResponseMock, getCreateProductionOrderResponseMock, getGetProductionPlanResponseMock, getGetStockAgeResponseMock, getGetFactoryTodayResponseMock, getUpdateProductionItemResponseMock, getGetProductionOrderResponseMock, getUpdateProductionOrderResponseMock, getCancelProductionOrderResponseMock, getCompleteProductionOrderResponseMock, getGetProductionLabelsResponseMock, getPreviewProductionOrderResponseMock, getStartProductionOrderResponseMock, getVoidProductionOrderResponseMock, getListProductionBomsResponseMock, getCreateProductionBomResponseMock, getListProductionLocationsResponseMock, getListProductionProductsResponseMock, getProductionReportConsumptionResponseMock, getProductionReportCostTrendResponseMock, getProductionReportOutputResponseMock, getProductionReportVarianceResponseMock, getProductionReportYieldResponseMock, getBookingBranchesResponseMock, getCreatePublicBookingResponseMock, getGetPublicBookingResponseMock, getUpdatePublicBookingResponseMock, getCancelPublicBookingResponseMock, getPublicBranchesResponseMock, getBookingInfoResponseMock, getBookingSlotsResponseMock, getPublicBranchCartQuoteResponseMock, getDeliveryQuoteResponseMock, getPublicMenuResponseMock, getCreateDeliveryOrderResponseMock, getGuestOrderHistoryResponseMock, getGuestPastLocationsResponseMock, getTrackDeliveryOrderResponseMock, getPublicGeocodeResponseMock, getPublicLoyaltyCardHeroResponseMock, getLoyaltyCardResponseMock, getLoyaltyCardOrdersResponseMock, getLoyaltyCardTapLinkResponseMock, getLoyaltyJoinResponseMock, getLoyaltyJoinInfoResponseMock, getLoyaltyTapLinkResponseMock, getLoyaltyTapStandResponseMock, getPublicMenuDisplayResponseMock, getOrderFlowTrackResponseMock, getOrderNowContextResponseMock, getOrderNowCombineResponseMock, getOrderNowReplaceIdentityResponseMock, getPublicOrgBrandResponseMock, getPublicOrgFaviconResponseMock, getPublicOrgLinksResponseMock, getOtpRequestResponseMock, getOtpVerifyResponseMock, getSignupResponseMock, getSignupOtpResponseMock, getSignupVerifyResponseMock, getPublicTableOrderResponseMock, getPublicTableResponseMock, getPublicTableCartQuoteResponseMock, getPublicTableMenuResponseMock, getListPurchaseOrdersResponseMock, getCreatePurchaseOrderResponseMock, getReorderSuggestionsResponseMock, getListPurchaseReturnsResponseMock, getCreateReturnResponseMock, getGetSupplierDocResponseMock, getUpdateSupplierDocResponseMock, getPutDocAllocationsResponseMock, getCancelSupplierDocResponseMock, getHoldSupplierDocResponseMock, getGetDocMatchResponseMock, getPostSupplierDocResponseMock, getReverseSupplierDocResponseMock, getGetPurchaseOrderResponseMock, getUpdatePurchaseOrderResponseMock, getListPurchaseOrderAlternativesResponseMock, getApprovePurchaseOrderResponseMock, getCancelPurchaseOrderResponseMock, getClosePurchaseOrderShortResponseMock, getListPoReceiptsResponseMock, getReceivePurchaseOrderResponseMock, getRejectPurchaseOrderResponseMock, getSendPurchaseOrderResponseMock, getSubmitPurchaseOrderResponseMock, getGetPayablesAgingResponseMock, getListSupplierDocsResponseMock, getCreateSupplierDocResponseMock, getBillFromOrdersResponseMock, getGetPayablesDueResponseMock, getListPurchaseLastPricesResponseMock, getGetPayablesLedgerResponseMock, getListOrgPurchaseOrdersResponseMock, getListPaymentTermsResponseMock, getCreatePaymentTermResponseMock, getListSupplierPaymentsResponseMock, getCreateSupplierPaymentResponseMock, getScheduleSupplierPaymentsResponseMock, getGetPurchasePriceResponseMock, getListPriceLinesResponseMock, getCreatePriceLineResponseMock, getReportPurchasesResponseMock, getReportInputVatResponseMock, getReportMatchExceptionsResponseMock, getReportOpenPosResponseMock, getReportSupplierPerformanceResponseMock, getReportPpvResponseMock, getGetPurchasingSettingsResponseMock, getPutPurchasingSettingsResponseMock, getListSupplierBalancesResponseMock, getListSuppliersResponseMock, getCreateSupplierResponseMock, getUpdatePaymentTermResponseMock, getGetSupplierPaymentResponseMock, getPutPaymentAllocationsResponseMock, getCancelSupplierPaymentResponseMock, getPostSupplierPaymentResponseMock, getReverseSupplierPaymentResponseMock, getUpdatePriceLineResponseMock, getUpdateSupplierResponseMock, getGetSupplierStatementResponseMock, getListMarketingLinksResponseMock, getCreateMarketingLinkResponseMock, getListBasesResponseMock, getCreateBaseResponseMock, getGetBaseResponseMock, getPatchBaseResponseMock, getPutBaseLinesResponseMock, getGetBaseUsageResponseMock, getListAddonIngredientsResponseMock, getGetRecipeBookResponseMock, getListDrinkRecipesResponseMock, getListStepPresetsResponseMock, getListRecipeStepsResponseMock, getPutRecipeStepsResponseMock, getCreateRefundResponseMock, getListOrderRefundsResponseMock, getGetRefundResponseMock, getBranchAddonSalesResponseMock, getBranchChannelBreakdownResponseMock, getBranchConsumptionResponseMock, getBranchDeliverySalesResponseMock, getBranchInventoryValuationResponseMock, getBranchCombinedItemSalesResponseMock, getBranchLowStockResponseMock, getBranchMaterialCostTrendResponseMock, getBranchPayoutsResponseMock, getBranchPayoutRowsResponseMock, getBranchPoLeadTimeResponseMock, getBranchPosMetricsResponseMock, getBranchSalesResponseMock, getBranchSalesPeakDaysResponseMock, getBranchSalesPeakHoursResponseMock, getBranchSalesTimeseriesResponseMock, getBranchShrinkageResponseMock, getBranchStockResponseMock, getBranchSupplierSpendResponseMock, getBranchTellerStatsResponseMock, getBranchTillSessionsResponseMock, getBranchWaiterStatsResponseMock, getBranchWasteReportResponseMock, getBundlesReportResponseMock, getComboMixResponseMock, getOrderFlowSpeedReportResponseMock, getAttendanceCorrectionsAuditResponseMock, getOrgBranchComparisonResponseMock, getOrgConsumptionResponseMock, getDeductionOverridesAuditResponseMock, getDiscountsAuditResponseMock, getOrgInventoryValuationResponseMock, getOrgLowStockResponseMock, getLoyaltyAdjustmentsAuditResponseMock, getManualDeductionsAuditResponseMock, getOrgMaterialCostTrendResponseMock, getOrgPoLeadTimeResponseMock, getPriceOverridesResponseMock, getRefundsAuditResponseMock, getOrgShrinkageResponseMock, getOrgSupplierSpendResponseMock, getOrgTaxReportResponseMock, getVoidsAuditResponseMock, getWaiversAuditResponseMock, getOrgWasteReportResponseMock, getShiftDeductionsResponseMock, getShiftSummaryResponseMock, getTillDeductionsResponseMock, getTillSummaryResponseMock, getGetSettingsResponseMock, getPutSettingsResponseMock, getListShiftsResponseMock, getGetCurrentShiftResponseMock, getOpenShiftResponseMock, getGetShiftResponseMock, getLegacyAddShiftCashMovementResponseMock, getCloseShiftResponseMock, getForceCloseShiftResponseMock, getGetShiftReportResponseMock, getListStaffDrinksResponseMock, getRecordStaffDrinkResponseMock, getSummarizeStaffDrinksResponseMock, getGetStaffPoolSettingsResponseMock, getPutStaffPoolSettingsResponseMock, getGetStaffPoolTodayResponseMock, getListAdjustmentsResponseMock, getCreateAdjustmentResponseMock, getDecideAdjustmentResponseMock, getStopAdjustmentResponseMock, getRecordAdvanceResponseMock, getReviewAdvanceResponseMock, getListAttendanceResponseMock, getCreateManualRecordResponseMock, getPunchForResponseMock, getGetAttendanceSettingsResponseMock, getPutAttendanceSettingsResponseMock, getListBranchRulesResponseMock, getAttendanceSummaryResponseMock, getTillPunchResponseMock, getCorrectRecordResponseMock, getDecideCoverResponseMock, getDecideOvertimeResponseMock, getBranchPeopleResponseMock, getListDepartmentsResponseMock, getCreateDepartmentResponseMock, getUpdateDepartmentResponseMock, getDisciplineReportResponseMock, getListEmployeesResponseMock, getCreateEmployeeResponseMock, getLinkableUsersResponseMock, getGetEmployeeResponseMock, getPutEmployeeResponseMock, getListDocumentsResponseMock, getCreateDocumentResponseMock, getPreferenceLogResponseMock, getListExpenseAdvancesResponseMock, getLogExpenseAdvanceResponseMock, getReassignExpenseAdvanceResponseMock, getListAttendanceFlagsResponseMock, getResolveFlagResponseMock, getDecideHolidayResponseMock, getMyAdjustmentsResponseMock, getMyAdvancesResponseMock, getCreateMyAdvanceResponseMock, getMyAttendanceResponseMock, getCheckInResponseMock, getCheckOutResponseMock, getMyContextResponseMock, getOpenCoverResponseMock, getMyCoverableResponseMock, getMyExpenseAdvancesResponseMock, getMyLeaveBalancesResponseMock, getMyNotificationsResponseMock, getMyEstimateResponseMock, getMyPayslipsResponseMock, getPingResponseMock, getAcceptStaffPrivacyResponseMock, getMyRequestsResponseMock, getCreateMyRequestResponseMock, getMyRosterResponseMock, getMyScheduleResponseMock, getAskSwapResponseMock, getAnswerSwapResponseMock, getCancelSwapResponseMock, getMyTodayResponseMock, getListOpenShiftsResponseMock, getPostOpenShiftResponseMock, getClaimOpenShiftResponseMock, getDecideClaimResponseMock, getWithdrawClaimResponseMock, getListAdvancesResponseMock, getCreateAdvanceAdminResponseMock, getListAuditResponseMock, getListBonusesResponseMock, getCurrentResponseMock, getListDeductionsResponseMock, getOverrideDeductionResponseMock, getUnwaiveDeductionResponseMock, getWaiveDeductionResponseMock, getListPeriodsResponseMock, getCreatePeriodResponseMock, getGeneratePeriodResponseMock, getListPayslipsResponseMock, getMarkPaidResponseMock, getPreviewPeriodResponseMock, getSetPeriodStatusResponseMock, getAdvancesResponseMock, getLabourVsSalesResponseMock, getPayrollHistoryResponseMock, getListRequestsResponseMock, getCreateRequestAdminResponseMock, getDecideRequestResponseMock, getRosterResponseMock, getGetCoverageResponseMock, getFairnessResponseMock, getFairnessAuditsResponseMock, getSuggestionsResponseMock, getListAssignmentsResponseMock, getCreateAssignmentResponseMock, getGetScheduledDayResponseMock, getPutDayResponseMock, getResetDayResponseMock, getMoveShiftResponseMock, getPutTimesResponseMock, getPutOverrideResponseMock, getListSwapsResponseMock, getTeamPresenceResponseMock, getListWorkShiftsResponseMock, getCreateWorkShiftResponseMock, getUpdateWorkShiftResponseMock, getListStocktakesResponseMock, getCreateStocktakeResponseMock, getGetStocktakeResponseMock, getCancelStocktakeResponseMock, getFinalizeStocktakeResponseMock, getUpsertItemsResponseMock, getVarianceReportResponseMock, getPullResponseMock, getReplayBatchResponseMock, getLegacyListTillEntitiesResponseMock, getListTillsResponseMock, getGetCurrentTillResponseMock, getListOpenTillsResponseMock, getOpenTillResponseMock, getGetOpenBillsNoticeResponseMock, getGetTillResponseMock, getListCashMovementsResponseMock, getAddCashMovementResponseMock, getCloseTillResponseMock, getClosePreviewResponseMock, getForceCloseTillResponseMock, getListTillRefundsResponseMock, getGetTillReportResponseMock, getListSpotViewsResponseMock, getCreateSpotViewResponseMock, getListTimezonesResponseMock, getUploadCategoryImageResponseMock, getUploadMenuItemImageResponseMock, getListUsersResponseMock, getCreateUserResponseMock, getSuggestPinResponseMock, getGetUserResponseMock, getUpdateUserResponseMock, getListUserBranchesResponseMock, getWhatsappLogoutResponseMock, getWhatsappPairResponseMock, getWhatsappPauseResponseMock, getWhatsappStatusResponseMock } from './api.faker';


export const getApiRootMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.get('*/', async (info: Parameters<HttpResponseResolver>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getMcpServerCardMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.get('*/.well-known/mcp/server-card.json', async (info: Parameters<HttpResponseResolver>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getDeleteAccountMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/accounting/accounts/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getUpdateAccountMockHandler = (overrideResponse?: Account | ((info: Parameters<HttpResponseResolver<{ id: string }, UpdateAccount>>[0]) => Promise<Account> | Account), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, UpdateAccount>('*/accounting/accounts/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, UpdateAccount>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdateAccountResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetJournalEntryMockHandler = (overrideResponse?: JournalEntry | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<JournalEntry> | JournalEntry), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/accounting/entries/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetJournalEntryResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteJournalEntryMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/accounting/entries/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getUpdateJournalEntryMockHandler = (overrideResponse?: JournalEntry | ((info: Parameters<HttpResponseResolver<{ id: string }, UpdateJournalEntry>>[0]) => Promise<JournalEntry> | JournalEntry), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, UpdateJournalEntry>('*/accounting/entries/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, UpdateJournalEntry>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdateJournalEntryResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPostJournalEntryMockHandler = (overrideResponse?: JournalEntry | ((info: Parameters<HttpResponseResolver<{ id: string }, PostJournalEntry>>[0]) => Promise<JournalEntry> | JournalEntry), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, PostJournalEntry>('*/accounting/entries/:id/post', async (info: Parameters<HttpResponseResolver<{ id: string }, PostJournalEntry>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPostJournalEntryResponseMock(),
      { status: 200
      })
  }, options)
}

export const getReverseJournalEntryMockHandler = (overrideResponse?: JournalEntry | ((info: Parameters<HttpResponseResolver<{ id: string }, ReverseJournalEntry>>[0]) => Promise<JournalEntry> | JournalEntry), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, ReverseJournalEntry>('*/accounting/entries/:id/reverse', async (info: Parameters<HttpResponseResolver<{ id: string }, ReverseJournalEntry>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getReverseJournalEntryResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListAccountsMockHandler = (overrideResponse?: Account[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<Account[]> | Account[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/accounting/orgs/:orgId/accounts', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListAccountsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateAccountMockHandler = (overrideResponse?: Account | ((info: Parameters<HttpResponseResolver<{ orgId: string }, CreateAccount>>[0]) => Promise<Account> | Account), options?: RequestHandlerOptions) => {
  return http.post<{ orgId: string }, CreateAccount>('*/accounting/orgs/:orgId/accounts', async (info: Parameters<HttpResponseResolver<{ orgId: string }, CreateAccount>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateAccountResponseMock(),
      { status: 201
      })
  }, options)
}

export const getListJournalEntriesMockHandler = (overrideResponse?: JournalEntryPage | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<JournalEntryPage> | JournalEntryPage), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/accounting/orgs/:orgId/entries', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListJournalEntriesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateJournalEntryMockHandler = (overrideResponse?: JournalEntry | ((info: Parameters<HttpResponseResolver<{ orgId: string }, CreateJournalEntry>>[0]) => Promise<JournalEntry> | JournalEntry), options?: RequestHandlerOptions) => {
  return http.post<{ orgId: string }, CreateJournalEntry>('*/accounting/orgs/:orgId/entries', async (info: Parameters<HttpResponseResolver<{ orgId: string }, CreateJournalEntry>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateJournalEntryResponseMock(),
      { status: 201
      })
  }, options)
}

export const getExportGeneralLedgerMockHandler = (overrideResponse?: LedgerExportRow[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<LedgerExportRow[]> | LedgerExportRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/accounting/orgs/:orgId/export/general-ledger', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getExportGeneralLedgerResponseMock(),
      { status: 200
      })
  }, options)
}

export const getExportJournalMockHandler = (overrideResponse?: JournalExportRow[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<JournalExportRow[]> | JournalExportRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/accounting/orgs/:orgId/export/journal', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getExportJournalResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetAccountMappingMockHandler = (overrideResponse?: AccountMapping | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<AccountMapping> | AccountMapping), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/accounting/orgs/:orgId/mapping', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetAccountMappingResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutAccountMappingMockHandler = (overrideResponse?: AccountMapping | ((info: Parameters<HttpResponseResolver<{ orgId: string }, PutAccountMapping>>[0]) => Promise<AccountMapping> | AccountMapping), options?: RequestHandlerOptions) => {
  return http.put<{ orgId: string }, PutAccountMapping>('*/accounting/orgs/:orgId/mapping', async (info: Parameters<HttpResponseResolver<{ orgId: string }, PutAccountMapping>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutAccountMappingResponseMock(),
      { status: 200
      })
  }, options)
}

export const getRunAccountingPosterMockHandler = (overrideResponse?: PosterRunResult | ((info: Parameters<HttpResponseResolver<{ orgId: string }, PostNowRequest>>[0]) => Promise<PosterRunResult> | PosterRunResult), options?: RequestHandlerOptions) => {
  return http.post<{ orgId: string }, PostNowRequest>('*/accounting/orgs/:orgId/post-now', async (info: Parameters<HttpResponseResolver<{ orgId: string }, PostNowRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getRunAccountingPosterResponseMock(),
      { status: 200
      })
  }, options)
}

export const getReportBalanceSheetMockHandler = (overrideResponse?: BalanceSheet | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<BalanceSheet> | BalanceSheet), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/accounting/orgs/:orgId/reports/balance-sheet', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getReportBalanceSheetResponseMock(),
      { status: 200
      })
  }, options)
}

export const getReportGeneralLedgerMockHandler = (overrideResponse?: GeneralLedger | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<GeneralLedger> | GeneralLedger), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/accounting/orgs/:orgId/reports/general-ledger', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getReportGeneralLedgerResponseMock(),
      { status: 200
      })
  }, options)
}

export const getReportProfitLossMockHandler = (overrideResponse?: ProfitLoss | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<ProfitLoss> | ProfitLoss), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/accounting/orgs/:orgId/reports/profit-loss', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getReportProfitLossResponseMock(),
      { status: 200
      })
  }, options)
}

export const getReportTrialBalanceMockHandler = (overrideResponse?: TrialBalance | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<TrialBalance> | TrialBalance), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/accounting/orgs/:orgId/reports/trial-balance', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getReportTrialBalanceResponseMock(),
      { status: 200
      })
  }, options)
}

export const getReportVatSummaryMockHandler = (overrideResponse?: VatSummary | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<VatSummary> | VatSummary), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/accounting/orgs/:orgId/reports/vat', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getReportVatSummaryResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetAccountingSettingsMockHandler = (overrideResponse?: AccountingSettings | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<AccountingSettings> | AccountingSettings), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/accounting/orgs/:orgId/settings', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetAccountingSettingsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutAccountingSettingsMockHandler = (overrideResponse?: AccountingSettings | ((info: Parameters<HttpResponseResolver<{ orgId: string }, UpdateAccountingSettings>>[0]) => Promise<AccountingSettings> | AccountingSettings), options?: RequestHandlerOptions) => {
  return http.put<{ orgId: string }, UpdateAccountingSettings>('*/accounting/orgs/:orgId/settings', async (info: Parameters<HttpResponseResolver<{ orgId: string }, UpdateAccountingSettings>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutAccountingSettingsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListUnpostedDocumentsMockHandler = (overrideResponse?: UnpostedDocument[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<UnpostedDocument[]> | UnpostedDocument[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/accounting/orgs/:orgId/unposted', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListUnpostedDocumentsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListAddonItemsMockHandler = (overrideResponse?: AddonItem[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<AddonItem[]> | AddonItem[]), options?: RequestHandlerOptions) => {
  return http.get('*/addon-items', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListAddonItemsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateAddonItemMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver<PathParams, CreateAddonItemRequest>>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateAddonItemRequest>('*/addon-items', async (info: Parameters<HttpResponseResolver<PathParams, CreateAddonItemRequest>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getListAddonCatalogMockHandler = (overrideResponse?: PaginatedAddonItems | ((info: Parameters<HttpResponseResolver>[0]) => Promise<PaginatedAddonItems> | PaginatedAddonItems), options?: RequestHandlerOptions) => {
  return http.get('*/addon-items/catalog', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListAddonCatalogResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteAddonItemMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/addon-items/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getUpdateAddonItemMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver<{ id: string }, UpdateAddonItemRequest>>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, UpdateAddonItemRequest>('*/addon-items/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, UpdateAddonItemRequest>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getListDumpsMockHandler = (overrideResponse?: DiagDumpList | ((info: Parameters<HttpResponseResolver>[0]) => Promise<DiagDumpList> | DiagDumpList), options?: RequestHandlerOptions) => {
  return http.get('*/admin/diag/dumps', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListDumpsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListReleasesMockHandler = (overrideResponse?: DiagReleaseList | ((info: Parameters<HttpResponseResolver>[0]) => Promise<DiagReleaseList> | DiagReleaseList), options?: RequestHandlerOptions) => {
  return http.get('*/admin/diag/releases', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListReleasesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getRevokeReleaseMockHandler = (overrideResponse?: DiagRelease | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<DiagRelease> | DiagRelease), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }>('*/admin/diag/releases/:id/revoke', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getRevokeReleaseResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListDiagRequestsMockHandler = (overrideResponse?: DiagRequestList | ((info: Parameters<HttpResponseResolver>[0]) => Promise<DiagRequestList> | DiagRequestList), options?: RequestHandlerOptions) => {
  return http.get('*/admin/diag/requests', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListDiagRequestsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getOpenRequestMockHandler = (overrideResponse?: DiagRequest | ((info: Parameters<HttpResponseResolver<PathParams, OpenRequest>>[0]) => Promise<DiagRequest> | DiagRequest), options?: RequestHandlerOptions) => {
  return http.post<PathParams, OpenRequest>('*/admin/diag/requests', async (info: Parameters<HttpResponseResolver<PathParams, OpenRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getOpenRequestResponseMock(),
      { status: 201
      })
  }, options)
}

export const getCloseRequestMockHandler = (overrideResponse?: DiagRequest | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<DiagRequest> | DiagRequest), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }>('*/admin/diag/requests/:id/close', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCloseRequestResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListTargetsMockHandler = (overrideResponse?: DiagTargets | ((info: Parameters<HttpResponseResolver>[0]) => Promise<DiagTargets> | DiagTargets), options?: RequestHandlerOptions) => {
  return http.get('*/admin/diag/targets', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListTargetsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getRevokeOrgSessionsMockHandler = (overrideResponse?: RevokeResponse | ((info: Parameters<HttpResponseResolver<{ id: string }, RevokeOrgRequest>>[0]) => Promise<RevokeResponse> | RevokeResponse), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, RevokeOrgRequest>('*/admin/orgs/:id/revoke-sessions', async (info: Parameters<HttpResponseResolver<{ id: string }, RevokeOrgRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getRevokeOrgSessionsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListSessionsMockHandler = (overrideResponse?: SessionPage | ((info: Parameters<HttpResponseResolver>[0]) => Promise<SessionPage> | SessionPage), options?: RequestHandlerOptions) => {
  return http.get('*/admin/sessions', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListSessionsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetSessionMockHandler = (overrideResponse?: SessionRow | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<SessionRow> | SessionRow), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/admin/sessions/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetSessionResponseMock(),
      { status: 200
      })
  }, options)
}

export const getRevokeSessionMockHandler = (overrideResponse?: RevokeResponse | ((info: Parameters<HttpResponseResolver<{ id: string }, RevokeRequest>>[0]) => Promise<RevokeResponse> | RevokeResponse), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, RevokeRequest>('*/admin/sessions/:id/revoke', async (info: Parameters<HttpResponseResolver<{ id: string }, RevokeRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getRevokeSessionResponseMock(),
      { status: 200
      })
  }, options)
}

export const getRevokeUserSessionsMockHandler = (overrideResponse?: RevokeResponse | ((info: Parameters<HttpResponseResolver<{ id: string }, RevokeRequest>>[0]) => Promise<RevokeResponse> | RevokeResponse), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, RevokeRequest>('*/admin/users/:id/revoke-sessions', async (info: Parameters<HttpResponseResolver<{ id: string }, RevokeRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getRevokeUserSessionsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getChatMockHandler = (overrideResponse?: AiChatResponse | ((info: Parameters<HttpResponseResolver<PathParams, AiChatRequest>>[0]) => Promise<AiChatResponse> | AiChatResponse), options?: RequestHandlerOptions) => {
  return http.post<PathParams, AiChatRequest>('*/ai/chat', async (info: Parameters<HttpResponseResolver<PathParams, AiChatRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getChatResponseMock(),
      { status: 200
      })
  }, options)
}

export const getChatStreamMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver<PathParams, AiChatRequest>>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.post<PathParams, AiChatRequest>('*/ai/chat/stream', async (info: Parameters<HttpResponseResolver<PathParams, AiChatRequest>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getListConversationsMockHandler = (overrideResponse?: ConversationList | ((info: Parameters<HttpResponseResolver>[0]) => Promise<ConversationList> | ConversationList), options?: RequestHandlerOptions) => {
  return http.get('*/ai/conversations', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListConversationsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetConversationMockHandler = (overrideResponse?: ConversationDetail | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<ConversationDetail> | ConversationDetail), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/ai/conversations/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetConversationResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteConversationMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/ai/conversations/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getRenameConversationMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }, RenameConversationRequest>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, RenameConversationRequest>('*/ai/conversations/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, RenameConversationRequest>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getGetJobMockHandler = (overrideResponse?: AssetJobView | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<AssetJobView> | AssetJobView), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/assets/jobs/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetJobResponseMock(),
      { status: 200
      })
  }, options)
}

export const getActivateMockHandler = (overrideResponse?: ActivateDeviceResponse | ((info: Parameters<HttpResponseResolver<PathParams, ActivateDeviceRequest>>[0]) => Promise<ActivateDeviceResponse> | ActivateDeviceResponse), options?: RequestHandlerOptions) => {
  return http.post<PathParams, ActivateDeviceRequest>('*/auth/activate-device', async (info: Parameters<HttpResponseResolver<PathParams, ActivateDeviceRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getActivateResponseMock(),
      { status: 200
      })
  }, options)
}

export const getAuthApproverMockHandler = (overrideResponse?: ApproverResponse | ((info: Parameters<HttpResponseResolver<PathParams, ApproverRequest>>[0]) => Promise<ApproverResponse> | ApproverResponse), options?: RequestHandlerOptions) => {
  return http.post<PathParams, ApproverRequest>('*/auth/approver', async (info: Parameters<HttpResponseResolver<PathParams, ApproverRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getAuthApproverResponseMock(),
      { status: 200
      })
  }, options)
}

export const getAuthzKeysMockHandler = (overrideResponse?: AuthzPublicKey[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<AuthzPublicKey[]> | AuthzPublicKey[]), options?: RequestHandlerOptions) => {
  return http.get('*/auth/authz-keys', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getAuthzKeysResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeviceSessionMockHandler = (overrideResponse?: LoginResponse | ((info: Parameters<HttpResponseResolver>[0]) => Promise<LoginResponse> | LoginResponse), options?: RequestHandlerOptions) => {
  return http.post('*/auth/device-session', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getDeviceSessionResponseMock(),
      { status: 200
      })
  }, options)
}

export const getLoginMockHandler = (overrideResponse?: LoginResponse | ((info: Parameters<HttpResponseResolver<PathParams, LoginRequest>>[0]) => Promise<LoginResponse> | LoginResponse), options?: RequestHandlerOptions) => {
  return http.post<PathParams, LoginRequest>('*/auth/login', async (info: Parameters<HttpResponseResolver<PathParams, LoginRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getLoginResponseMock(),
      { status: 200
      })
  }, options)
}

export const getMeMockHandler = (overrideResponse?: MeResponse | ((info: Parameters<HttpResponseResolver>[0]) => Promise<MeResponse> | MeResponse), options?: RequestHandlerOptions) => {
  return http.get('*/auth/me', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getMeResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetMyPermissionsMockHandler = (overrideResponse?: AuthPermissionsResponse | ((info: Parameters<HttpResponseResolver>[0]) => Promise<AuthPermissionsResponse> | AuthPermissionsResponse), options?: RequestHandlerOptions) => {
  return http.get('*/auth/permissions', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetMyPermissionsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getResolveBranchMockHandler = (overrideResponse?: ResolveBranchResponse | ((info: Parameters<HttpResponseResolver<PathParams, ResolveBranchRequest>>[0]) => Promise<ResolveBranchResponse> | ResolveBranchResponse), options?: RequestHandlerOptions) => {
  return http.post<PathParams, ResolveBranchRequest>('*/auth/resolve-branch', async (info: Parameters<HttpResponseResolver<PathParams, ResolveBranchRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getResolveBranchResponseMock(),
      { status: 200
      })
  }, options)
}

export const getAdoptMockHandler = (overrideResponse?: SessionTokenResponse | ((info: Parameters<HttpResponseResolver>[0]) => Promise<SessionTokenResponse> | SessionTokenResponse), options?: RequestHandlerOptions) => {
  return http.get('*/auth/session', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getAdoptResponseMock(),
      { status: 200
      })
  }, options)
}

export const getShareMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.post('*/auth/session', async (info: Parameters<HttpResponseResolver>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getEndMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete('*/auth/session', async (info: Parameters<HttpResponseResolver>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getStaffOtpRequestMockHandler = (overrideResponse?: StaffOtpSent | ((info: Parameters<HttpResponseResolver<PathParams, StaffOtpRequest>>[0]) => Promise<StaffOtpSent> | StaffOtpSent), options?: RequestHandlerOptions) => {
  return http.post<PathParams, StaffOtpRequest>('*/auth/staff/otp/request', async (info: Parameters<HttpResponseResolver<PathParams, StaffOtpRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getStaffOtpRequestResponseMock(),
      { status: 200
      })
  }, options)
}

export const getStaffOtpVerifyMockHandler = (overrideResponse?: StaffSession | ((info: Parameters<HttpResponseResolver<PathParams, StaffOtpVerify>>[0]) => Promise<StaffSession> | StaffSession), options?: RequestHandlerOptions) => {
  return http.post<PathParams, StaffOtpVerify>('*/auth/staff/otp/verify', async (info: Parameters<HttpResponseResolver<PathParams, StaffOtpVerify>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getStaffOtpVerifyResponseMock(),
      { status: 200
      })
  }, options)
}

export const getStaffTokenRefreshMockHandler = (overrideResponse?: StaffTokenRefresh | ((info: Parameters<HttpResponseResolver>[0]) => Promise<StaffTokenRefresh> | StaffTokenRefresh), options?: RequestHandlerOptions) => {
  return http.post('*/auth/staff/refresh', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getStaffTokenRefreshResponseMock(),
      { status: 200
      })
  }, options)
}

export const getExplainMockHandler = (overrideResponse?: Explanation | ((info: Parameters<HttpResponseResolver>[0]) => Promise<Explanation> | Explanation), options?: RequestHandlerOptions) => {
  return http.get('*/authz/explain', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getExplainResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListFlagsMockHandler = (overrideResponse?: ReplayFlag[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<ReplayFlag[]> | ReplayFlag[]), options?: RequestHandlerOptions) => {
  return http.get('*/authz/flags', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListFlagsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBulkReviewFlagsMockHandler = (overrideResponse?: BulkReviewResult | ((info: Parameters<HttpResponseResolver<PathParams, BulkReviewRequest>>[0]) => Promise<BulkReviewResult> | BulkReviewResult), options?: RequestHandlerOptions) => {
  return http.post<PathParams, BulkReviewRequest>('*/authz/flags/bulk-review', async (info: Parameters<HttpResponseResolver<PathParams, BulkReviewRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBulkReviewFlagsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getReviewFlagMockHandler = (overrideResponse?: ReviewedOut | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<ReviewedOut> | ReviewedOut), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }>('*/authz/flags/:id/review', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getReviewFlagResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetMyAuthzMockHandler = (overrideResponse?: MyAuthz | ((info: Parameters<HttpResponseResolver>[0]) => Promise<MyAuthz> | MyAuthz), options?: RequestHandlerOptions) => {
  return http.get('*/authz/me', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetMyAuthzResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetPolicyMockHandler = (overrideResponse?: PolicyEntry[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<PolicyEntry[]> | PolicyEntry[]), options?: RequestHandlerOptions) => {
  return http.get('*/authz/policy', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetPolicyResponseMock(),
      { status: 200
      })
  }, options)
}

export const getSetPolicyMockHandler = (overrideResponse?: PolicyEntry[] | ((info: Parameters<HttpResponseResolver<PathParams, PolicyEntry>>[0]) => Promise<PolicyEntry[]> | PolicyEntry[]), options?: RequestHandlerOptions) => {
  return http.put<PathParams, PolicyEntry>('*/authz/policy', async (info: Parameters<HttpResponseResolver<PathParams, PolicyEntry>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getSetPolicyResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListRolesMockHandler = (overrideResponse?: RoleView[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<RoleView[]> | RoleView[]), options?: RequestHandlerOptions) => {
  return http.get('*/authz/roles', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListRolesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateRoleMockHandler = (overrideResponse?: RoleView | ((info: Parameters<HttpResponseResolver<PathParams, CreateRoleRequest>>[0]) => Promise<RoleView> | RoleView), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateRoleRequest>('*/authz/roles', async (info: Parameters<HttpResponseResolver<PathParams, CreateRoleRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateRoleResponseMock(),
      { status: 201
      })
  }, options)
}

export const getDeleteRoleMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/authz/roles/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getRenameRoleMockHandler = (overrideResponse?: RoleView | ((info: Parameters<HttpResponseResolver<{ id: string }, RenameRoleRequest>>[0]) => Promise<RoleView> | RoleView), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, RenameRoleRequest>('*/authz/roles/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, RenameRoleRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getRenameRoleResponseMock(),
      { status: 200
      })
  }, options)
}

export const getSetRoleGrantMockHandler = (overrideResponse?: RoleView | ((info: Parameters<HttpResponseResolver<{ id: string }, SetGrantRequest>>[0]) => Promise<RoleView> | RoleView), options?: RequestHandlerOptions) => {
  return http.put<{ id: string }, SetGrantRequest>('*/authz/roles/:id/grants', async (info: Parameters<HttpResponseResolver<{ id: string }, SetGrantRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getSetRoleGrantResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUserAccessMockHandler = (overrideResponse?: UserAccess | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<UserAccess> | UserAccess), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/authz/users/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUserAccessResponseMock(),
      { status: 200
      })
  }, options)
}

export const getSetAssignmentsMockHandler = (overrideResponse?: UserAccess | ((info: Parameters<HttpResponseResolver<{ id: string }, SetAssignmentsRequest>>[0]) => Promise<UserAccess> | UserAccess), options?: RequestHandlerOptions) => {
  return http.put<{ id: string }, SetAssignmentsRequest>('*/authz/users/:id/assignments', async (info: Parameters<HttpResponseResolver<{ id: string }, SetAssignmentsRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getSetAssignmentsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getSetOverrideMockHandler = (overrideResponse?: UserAccess | ((info: Parameters<HttpResponseResolver<{ id: string }, SetOverrideRequest>>[0]) => Promise<UserAccess> | UserAccess), options?: RequestHandlerOptions) => {
  return http.put<{ id: string }, SetOverrideRequest>('*/authz/users/:id/overrides', async (info: Parameters<HttpResponseResolver<{ id: string }, SetOverrideRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getSetOverrideResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListBookingsMockHandler = (overrideResponse?: BookingView[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<BookingView[]> | BookingView[]), options?: RequestHandlerOptions) => {
  return http.get('*/bookings', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListBookingsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateBookingMockHandler = (overrideResponse?: BookingView | ((info: Parameters<HttpResponseResolver<PathParams, CreateBookingRequest>>[0]) => Promise<BookingView> | BookingView), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateBookingRequest>('*/bookings', async (info: Parameters<HttpResponseResolver<PathParams, CreateBookingRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateBookingResponseMock(),
      { status: 201
      })
  }, options)
}

export const getBookingAvailabilityMockHandler = (overrideResponse?: AvailabilityResponse | ((info: Parameters<HttpResponseResolver>[0]) => Promise<AvailabilityResponse> | AvailabilityResponse), options?: RequestHandlerOptions) => {
  return http.get('*/bookings/availability', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBookingAvailabilityResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetBookingSettingsMockHandler = (overrideResponse?: BookingSettings | ((info: Parameters<HttpResponseResolver>[0]) => Promise<BookingSettings> | BookingSettings), options?: RequestHandlerOptions) => {
  return http.get('*/bookings/settings', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetBookingSettingsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutBookingSettingsMockHandler = (overrideResponse?: BookingSettings | ((info: Parameters<HttpResponseResolver<PathParams, BookingSettings>>[0]) => Promise<BookingSettings> | BookingSettings), options?: RequestHandlerOptions) => {
  return http.put<PathParams, BookingSettings>('*/bookings/settings', async (info: Parameters<HttpResponseResolver<PathParams, BookingSettings>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutBookingSettingsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBookingStatsMockHandler = (overrideResponse?: BookingStats | ((info: Parameters<HttpResponseResolver>[0]) => Promise<BookingStats> | BookingStats), options?: RequestHandlerOptions) => {
  return http.get('*/bookings/stats', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBookingStatsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetBookingMockHandler = (overrideResponse?: BookingView | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<BookingView> | BookingView), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/bookings/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetBookingResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUpdateBookingMockHandler = (overrideResponse?: BookingView | ((info: Parameters<HttpResponseResolver<{ id: string }, UpdateBookingRequest>>[0]) => Promise<BookingView> | BookingView), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, UpdateBookingRequest>('*/bookings/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, UpdateBookingRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdateBookingResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCancelBookingMockHandler = (overrideResponse?: BookingView | ((info: Parameters<HttpResponseResolver<{ id: string }, CancelBookingRequest>>[0]) => Promise<BookingView> | BookingView), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, CancelBookingRequest>('*/bookings/:id/cancel', async (info: Parameters<HttpResponseResolver<{ id: string }, CancelBookingRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCancelBookingResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCompleteBookingMockHandler = (overrideResponse?: BookingView | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<BookingView> | BookingView), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }>('*/bookings/:id/complete', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCompleteBookingResponseMock(),
      { status: 200
      })
  }, options)
}

export const getNoShowBookingMockHandler = (overrideResponse?: BookingView | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<BookingView> | BookingView), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }>('*/bookings/:id/no-show', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getNoShowBookingResponseMock(),
      { status: 200
      })
  }, options)
}

export const getSeatBookingMockHandler = (overrideResponse?: BookingView | ((info: Parameters<HttpResponseResolver<{ id: string }, SeatBookingRequest>>[0]) => Promise<BookingView> | BookingView), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, SeatBookingRequest>('*/bookings/:id/seat', async (info: Parameters<HttpResponseResolver<{ id: string }, SeatBookingRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getSeatBookingResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListBranchAddonOverridesMockHandler = (overrideResponse?: BranchAddonOverride[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<BranchAddonOverride[]> | BranchAddonOverride[]), options?: RequestHandlerOptions) => {
  return http.get('*/branch-addon-overrides', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListBranchAddonOverridesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUpsertBranchAddonOverrideMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver<PathParams, BranchAddonOverrideInput>>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.put<PathParams, BranchAddonOverrideInput>('*/branch-addon-overrides', async (info: Parameters<HttpResponseResolver<PathParams, BranchAddonOverrideInput>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getDeleteBranchAddonOverrideMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.delete('*/branch-addon-overrides', async (info: Parameters<HttpResponseResolver>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getListBranchDoseStopsMockHandler = (overrideResponse?: BranchDoseStops[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<BranchDoseStops[]> | BranchDoseStops[]), options?: RequestHandlerOptions) => {
  return http.get('*/branch-dose-stops', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListBranchDoseStopsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutBranchDoseStopsMockHandler = (overrideResponse?: BranchDoseStops[] | ((info: Parameters<HttpResponseResolver<{ bid: string; gid: string }, DoseStopsInput>>[0]) => Promise<BranchDoseStops[]> | BranchDoseStops[]), options?: RequestHandlerOptions) => {
  return http.put<{ bid: string; gid: string }, DoseStopsInput>('*/branch-dose-stops/:bid/:gid', async (info: Parameters<HttpResponseResolver<{ bid: string; gid: string }, DoseStopsInput>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutBranchDoseStopsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteBranchDoseStopsMockHandler = (overrideResponse?: BranchDoseStops[] | ((info: Parameters<HttpResponseResolver<{ bid: string; gid: string }>>[0]) => Promise<BranchDoseStops[]> | BranchDoseStops[]), options?: RequestHandlerOptions) => {
  return http.delete<{ bid: string; gid: string }>('*/branch-dose-stops/:bid/:gid', async (info: Parameters<HttpResponseResolver<{ bid: string; gid: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getDeleteBranchDoseStopsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListBranchMenuOverridesMockHandler = (overrideResponse?: BranchMenuOverride[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<BranchMenuOverride[]> | BranchMenuOverride[]), options?: RequestHandlerOptions) => {
  return http.get('*/branch-menu-overrides', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListBranchMenuOverridesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUpsertBranchMenuOverrideMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver<PathParams, BranchMenuOverrideInput>>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.put<PathParams, BranchMenuOverrideInput>('*/branch-menu-overrides', async (info: Parameters<HttpResponseResolver<PathParams, BranchMenuOverrideInput>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getDeleteBranchMenuOverrideMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.delete('*/branch-menu-overrides', async (info: Parameters<HttpResponseResolver>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getGetPlanMockHandler = (overrideResponse?: BranchPlanView | ((info: Parameters<HttpResponseResolver>[0]) => Promise<BranchPlanView> | BranchPlanView), options?: RequestHandlerOptions) => {
  return http.get('*/branch-plan', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetPlanResponseMock(),
      { status: 200
      })
  }, options)
}

export const getSavePlanMockHandler = (overrideResponse?: BranchPlanView | ((info: Parameters<HttpResponseResolver<PathParams, SavePlanRequest>>[0]) => Promise<BranchPlanView> | BranchPlanView), options?: RequestHandlerOptions) => {
  return http.put<PathParams, SavePlanRequest>('*/branch-plan', async (info: Parameters<HttpResponseResolver<PathParams, SavePlanRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getSavePlanResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListVersionsMockHandler = (overrideResponse?: PlanVersionView[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<PlanVersionView[]> | PlanVersionView[]), options?: RequestHandlerOptions) => {
  return http.get('*/branch-plan/versions', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListVersionsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListBranchesMockHandler = (overrideResponse?: Branch[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<Branch[]> | Branch[]), options?: RequestHandlerOptions) => {
  return http.get('*/branches', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListBranchesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateBranchMockHandler = (overrideResponse?: Branch | ((info: Parameters<HttpResponseResolver<PathParams, CreateBranchRequest>>[0]) => Promise<Branch> | Branch), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateBranchRequest>('*/branches', async (info: Parameters<HttpResponseResolver<PathParams, CreateBranchRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateBranchResponseMock(),
      { status: 201
      })
  }, options)
}

export const getGetBranchMockHandler = (overrideResponse?: Branch | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<Branch> | Branch), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/branches/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetBranchResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUpdateBranchMockHandler = (overrideResponse?: Branch | ((info: Parameters<HttpResponseResolver<{ id: string }, UpdateBranchRequest>>[0]) => Promise<Branch> | Branch), options?: RequestHandlerOptions) => {
  return http.put<{ id: string }, UpdateBranchRequest>('*/branches/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, UpdateBranchRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdateBranchResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteBranchMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/branches/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getPatchBranchMockHandler = (overrideResponse?: Branch | ((info: Parameters<HttpResponseResolver<{ id: string }, UpdateBranchRequest>>[0]) => Promise<Branch> | Branch), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, UpdateBranchRequest>('*/branches/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, UpdateBranchRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPatchBranchResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBranchBookingQrMockHandler = (overrideResponse?: QrResponse | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<QrResponse> | QrResponse), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/branches/:id/booking-qr', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBranchBookingQrResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBranchLoyaltyQrMockHandler = (overrideResponse?: QrResponse | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<QrResponse> | QrResponse), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/branches/:id/loyalty-qr', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBranchLoyaltyQrResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBranchQrMockHandler = (overrideResponse?: QrResponse | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<QrResponse> | QrResponse), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/branches/:id/qr', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBranchQrResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListTablesMockHandler = (overrideResponse?: BranchTable[] | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<BranchTable[]> | BranchTable[]), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/branches/:id/tables', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListTablesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateTableMockHandler = (overrideResponse?: BranchTable | ((info: Parameters<HttpResponseResolver<{ id: string }, CreateTableRequest>>[0]) => Promise<BranchTable> | BranchTable), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, CreateTableRequest>('*/branches/:id/tables', async (info: Parameters<HttpResponseResolver<{ id: string }, CreateTableRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateTableResponseMock(),
      { status: 201
      })
  }, options)
}

export const getDeleteTableMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string; tid: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string; tid: string }>('*/branches/:id/tables/:tid', async (info: Parameters<HttpResponseResolver<{ id: string; tid: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getTableQrMockHandler = (overrideResponse?: QrResponse | ((info: Parameters<HttpResponseResolver<{ id: string; tid: string }>>[0]) => Promise<QrResponse> | QrResponse), options?: RequestHandlerOptions) => {
  return http.get<{ id: string; tid: string }>('*/branches/:id/tables/:tid/qr', async (info: Parameters<HttpResponseResolver<{ id: string; tid: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getTableQrResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCatalogSyncMockHandler = (overrideResponse?: CatalogSyncResponse | ((info: Parameters<HttpResponseResolver>[0]) => Promise<CatalogSyncResponse> | CatalogSyncResponse), options?: RequestHandlerOptions) => {
  return http.get('*/catalog/sync', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCatalogSyncResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListCategoriesMockHandler = (overrideResponse?: Category[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<Category[]> | Category[]), options?: RequestHandlerOptions) => {
  return http.get('*/categories', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListCategoriesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateCategoryMockHandler = (overrideResponse?: Category | ((info: Parameters<HttpResponseResolver<PathParams, CreateCategoryRequest>>[0]) => Promise<Category> | Category), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateCategoryRequest>('*/categories', async (info: Parameters<HttpResponseResolver<PathParams, CreateCategoryRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateCategoryResponseMock(),
      { status: 201
      })
  }, options)
}

export const getReorderCategoriesMockHandler = (overrideResponse?: Category[] | ((info: Parameters<HttpResponseResolver<PathParams, ReorderCategoriesRequest>>[0]) => Promise<Category[]> | Category[]), options?: RequestHandlerOptions) => {
  return http.put<PathParams, ReorderCategoriesRequest>('*/categories/order', async (info: Parameters<HttpResponseResolver<PathParams, ReorderCategoriesRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getReorderCategoriesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteCategoryMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/categories/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getUpdateCategoryMockHandler = (overrideResponse?: Category | ((info: Parameters<HttpResponseResolver<{ id: string }, UpdateCategoryRequest>>[0]) => Promise<Category> | Category), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, UpdateCategoryRequest>('*/categories/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, UpdateCategoryRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdateCategoryResponseMock(),
      { status: 200
      })
  }, options)
}

export const getSetCategoryImageMockHandler = (overrideResponse?: Category | ((info: Parameters<HttpResponseResolver<{ id: string }, SetCategoryImageRequest>>[0]) => Promise<Category> | Category), options?: RequestHandlerOptions) => {
  return http.put<{ id: string }, SetCategoryImageRequest>('*/categories/:id/image', async (info: Parameters<HttpResponseResolver<{ id: string }, SetCategoryImageRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getSetCategoryImageResponseMock(),
      { status: 200
      })
  }, options)
}

export const getClearCategoryImageMockHandler = (overrideResponse?: Category | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<Category> | Category), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/categories/:id/image', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getClearCategoryImageResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListCategoryImagesMockHandler = (overrideResponse?: CategoryImageCatalog | ((info: Parameters<HttpResponseResolver>[0]) => Promise<CategoryImageCatalog> | CategoryImageCatalog), options?: RequestHandlerOptions) => {
  return http.get('*/category-images', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListCategoryImagesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetCategoryImageArtMockHandler = (overrideResponse?: Blob | ((info: Parameters<HttpResponseResolver<{ file: string }>>[0]) => Promise<Blob> | Blob), options?: RequestHandlerOptions) => {
  return http.get<{ file: string }>('*/category-images/:file', async (info: Parameters<HttpResponseResolver<{ file: string }>>[0]) => {

  const binaryBody = overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetCategoryImageArtResponseMock();
    return new HttpResponse(binaryBody,
      { status: 200,
        headers: { 'Content-Type': 'image/svg+xml' }
      })
  }, options)
}

export const getListChoiceTemplatesMockHandler = (overrideResponse?: TemplateOffer[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<TemplateOffer[]> | TemplateOffer[]), options?: RequestHandlerOptions) => {
  return http.get('*/choice-templates', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListChoiceTemplatesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListChoicesMockHandler = (overrideResponse?: ChoiceSummary[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<ChoiceSummary[]> | ChoiceSummary[]), options?: RequestHandlerOptions) => {
  return http.get('*/choices', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListChoicesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateChoiceMockHandler = (overrideResponse?: ChoiceDoc | ((info: Parameters<HttpResponseResolver<PathParams, CreateChoiceRequest>>[0]) => Promise<ChoiceDoc> | ChoiceDoc), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateChoiceRequest>('*/choices', async (info: Parameters<HttpResponseResolver<PathParams, CreateChoiceRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateChoiceResponseMock(),
      { status: 201
      })
  }, options)
}

export const getPreviewChoiceMockHandler = (overrideResponse?: ChoicePreview | ((info: Parameters<HttpResponseResolver<PathParams, ChoiceDoc>>[0]) => Promise<ChoicePreview> | ChoicePreview), options?: RequestHandlerOptions) => {
  return http.post<PathParams, ChoiceDoc>('*/choices/preview', async (info: Parameters<HttpResponseResolver<PathParams, ChoiceDoc>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPreviewChoiceResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetChoiceMockHandler = (overrideResponse?: ChoiceDoc | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<ChoiceDoc> | ChoiceDoc), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/choices/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetChoiceResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutChoiceMockHandler = (overrideResponse?: ChoiceDoc | ((info: Parameters<HttpResponseResolver<{ id: string }, ChoiceDoc>>[0]) => Promise<ChoiceDoc> | ChoiceDoc), options?: RequestHandlerOptions) => {
  return http.put<{ id: string }, ChoiceDoc>('*/choices/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, ChoiceDoc>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutChoiceResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteChoiceMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/choices/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getListCombinedCategoriesMockHandler = (overrideResponse?: CombinedCategory[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<CombinedCategory[]> | CombinedCategory[]), options?: RequestHandlerOptions) => {
  return http.get('*/combined-categories', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListCombinedCategoriesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateCombinedCategoryMockHandler = (overrideResponse?: CombinedCategory | ((info: Parameters<HttpResponseResolver<PathParams, CreateCombinedCategoryRequest>>[0]) => Promise<CombinedCategory> | CombinedCategory), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateCombinedCategoryRequest>('*/combined-categories', async (info: Parameters<HttpResponseResolver<PathParams, CreateCombinedCategoryRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateCombinedCategoryResponseMock(),
      { status: 201
      })
  }, options)
}

export const getReorderCombinedCategoriesMockHandler = (overrideResponse?: CombinedCategory[] | ((info: Parameters<HttpResponseResolver<PathParams, ReorderCombinedCategoriesRequest>>[0]) => Promise<CombinedCategory[]> | CombinedCategory[]), options?: RequestHandlerOptions) => {
  return http.put<PathParams, ReorderCombinedCategoriesRequest>('*/combined-categories/order', async (info: Parameters<HttpResponseResolver<PathParams, ReorderCombinedCategoriesRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getReorderCombinedCategoriesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteCombinedCategoryMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/combined-categories/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getUpdateCombinedCategoryMockHandler = (overrideResponse?: CombinedCategory | ((info: Parameters<HttpResponseResolver<{ id: string }, UpdateCombinedCategoryRequest>>[0]) => Promise<CombinedCategory> | CombinedCategory), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, UpdateCombinedCategoryRequest>('*/combined-categories/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, UpdateCombinedCategoryRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdateCombinedCategoryResponseMock(),
      { status: 200
      })
  }, options)
}

export const getHideCombinedCategoryMockHandler = (overrideResponse?: CombinedCategory | ((info: Parameters<HttpResponseResolver<{ id: string; branchId: string }>>[0]) => Promise<CombinedCategory> | CombinedCategory), options?: RequestHandlerOptions) => {
  return http.put<{ id: string; branchId: string }>('*/combined-categories/:id/hidden-branches/:branchId', async (info: Parameters<HttpResponseResolver<{ id: string; branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getHideCombinedCategoryResponseMock(),
      { status: 200
      })
  }, options)
}

export const getShowCombinedCategoryMockHandler = (overrideResponse?: CombinedCategory | ((info: Parameters<HttpResponseResolver<{ id: string; branchId: string }>>[0]) => Promise<CombinedCategory> | CombinedCategory), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string; branchId: string }>('*/combined-categories/:id/hidden-branches/:branchId', async (info: Parameters<HttpResponseResolver<{ id: string; branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getShowCombinedCategoryResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListCombosMockHandler = (overrideResponse?: PaginatedCombos | ((info: Parameters<HttpResponseResolver>[0]) => Promise<PaginatedCombos> | PaginatedCombos), options?: RequestHandlerOptions) => {
  return http.get('*/combos', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListCombosResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateComboMockHandler = (overrideResponse?: Combo | ((info: Parameters<HttpResponseResolver<PathParams, ComboWrite>>[0]) => Promise<Combo> | Combo), options?: RequestHandlerOptions) => {
  return http.post<PathParams, ComboWrite>('*/combos', async (info: Parameters<HttpResponseResolver<PathParams, ComboWrite>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateComboResponseMock(),
      { status: 201
      })
  }, options)
}

export const getComboEconomicsMockHandler = (overrideResponse?: ComboEconomics | ((info: Parameters<HttpResponseResolver<PathParams, ComboEconomicsRequest>>[0]) => Promise<ComboEconomics> | ComboEconomics), options?: RequestHandlerOptions) => {
  return http.post<PathParams, ComboEconomicsRequest>('*/combos/economics', async (info: Parameters<HttpResponseResolver<PathParams, ComboEconomicsRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getComboEconomicsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetComboMockHandler = (overrideResponse?: Combo | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<Combo> | Combo), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/combos/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetComboResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUpdateComboMockHandler = (overrideResponse?: Combo | ((info: Parameters<HttpResponseResolver<{ id: string }, ComboWrite>>[0]) => Promise<Combo> | Combo), options?: RequestHandlerOptions) => {
  return http.put<{ id: string }, ComboWrite>('*/combos/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, ComboWrite>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdateComboResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListAddonCostsMockHandler = (overrideResponse?: AddonCost[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<AddonCost[]> | AddonCost[]), options?: RequestHandlerOptions) => {
  return http.get('*/costing/addon-items', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListAddonCostsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListMenuCatalogMockHandler = (overrideResponse?: PaginatedMenuItems | ((info: Parameters<HttpResponseResolver>[0]) => Promise<PaginatedMenuItems> | PaginatedMenuItems), options?: RequestHandlerOptions) => {
  return http.get('*/costing/catalog', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListMenuCatalogResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListSkuCostsMockHandler = (overrideResponse?: SkuCost[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<SkuCost[]> | SkuCost[]), options?: RequestHandlerOptions) => {
  return http.get('*/costing/menu-items', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListSkuCostsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListCustomersMockHandler = (overrideResponse?: Customer[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<Customer[]> | Customer[]), options?: RequestHandlerOptions) => {
  return http.get('*/customers', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListCustomersResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateCustomerMockHandler = (overrideResponse?: CustomerDetail | ((info: Parameters<HttpResponseResolver<PathParams, CreateCustomerRequest>>[0]) => Promise<CustomerDetail> | CustomerDetail), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateCustomerRequest>('*/customers', async (info: Parameters<HttpResponseResolver<PathParams, CreateCustomerRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateCustomerResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetCustomerMockHandler = (overrideResponse?: CustomerDetail | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<CustomerDetail> | CustomerDetail), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/customers/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetCustomerResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUpdateCustomerMockHandler = (overrideResponse?: CustomerDetail | ((info: Parameters<HttpResponseResolver<{ id: string }, UpdateCustomerRequest>>[0]) => Promise<CustomerDetail> | CustomerDetail), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, UpdateCustomerRequest>('*/customers/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, UpdateCustomerRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdateCustomerResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListCustomerAddressesMockHandler = (overrideResponse?: CustomerAddress[] | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<CustomerAddress[]> | CustomerAddress[]), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/customers/:id/addresses', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListCustomerAddressesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListCustomerBookingsMockHandler = (overrideResponse?: BookingView[] | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<BookingView[]> | BookingView[]), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/customers/:id/bookings', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListCustomerBookingsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getEraseCustomerMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }>('*/customers/:id/erase', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getMergeCustomerMockHandler = (overrideResponse?: CustomerDetail | ((info: Parameters<HttpResponseResolver<{ id: string }, MergeCustomerRequest>>[0]) => Promise<CustomerDetail> | CustomerDetail), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, MergeCustomerRequest>('*/customers/:id/merge', async (info: Parameters<HttpResponseResolver<{ id: string }, MergeCustomerRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getMergeCustomerResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListDealsMockHandler = (overrideResponse?: DealRule[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<DealRule[]> | DealRule[]), options?: RequestHandlerOptions) => {
  return http.get('*/deals', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListDealsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateDealMockHandler = (overrideResponse?: DealRule | ((info: Parameters<HttpResponseResolver<PathParams, DealWrite>>[0]) => Promise<DealRule> | DealRule), options?: RequestHandlerOptions) => {
  return http.post<PathParams, DealWrite>('*/deals', async (info: Parameters<HttpResponseResolver<PathParams, DealWrite>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateDealResponseMock(),
      { status: 201
      })
  }, options)
}

export const getUpdateDealMockHandler = (overrideResponse?: DealRule | ((info: Parameters<HttpResponseResolver<{ id: string }, DealWrite>>[0]) => Promise<DealRule> | DealRule), options?: RequestHandlerOptions) => {
  return http.put<{ id: string }, DealWrite>('*/deals/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, DealWrite>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdateDealResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteDealMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/deals/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getPutDealBranchMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string; branchId: string }, DealBranchWrite>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.put<{ id: string; branchId: string }, DealBranchWrite>('*/deals/:id/branches/:branchId', async (info: Parameters<HttpResponseResolver<{ id: string; branchId: string }, DealBranchWrite>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getDeleteDealBranchMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string; branchId: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string; branchId: string }>('*/deals/:id/branches/:branchId', async (info: Parameters<HttpResponseResolver<{ id: string; branchId: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getListDeliveryOrdersMockHandler = (overrideResponse?: DeliveryOrder[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<DeliveryOrder[]> | DeliveryOrder[]), options?: RequestHandlerOptions) => {
  return http.get('*/delivery-orders', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListDeliveryOrdersResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetDeliveryOrderMockHandler = (overrideResponse?: DeliveryOrder | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<DeliveryOrder> | DeliveryOrder), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/delivery-orders/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetDeliveryOrderResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCancelDeliveryOrderMockHandler = (overrideResponse?: DeliveryOrder | ((info: Parameters<HttpResponseResolver<{ id: string }, CancelInput>>[0]) => Promise<DeliveryOrder> | DeliveryOrder), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, CancelInput>('*/delivery-orders/:id/cancel', async (info: Parameters<HttpResponseResolver<{ id: string }, CancelInput>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCancelDeliveryOrderResponseMock(),
      { status: 200
      })
  }, options)
}

export const getFinalizeDeliveryOrderMockHandler = (overrideResponse?: FinalizeResponse | ((info: Parameters<HttpResponseResolver<{ id: string }, FinalizeInput>>[0]) => Promise<FinalizeResponse> | FinalizeResponse), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, FinalizeInput>('*/delivery-orders/:id/finalize', async (info: Parameters<HttpResponseResolver<{ id: string }, FinalizeInput>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getFinalizeDeliveryOrderResponseMock(),
      { status: 200
      })
  }, options)
}

export const getSetPrepTimeMockHandler = (overrideResponse?: DeliveryOrder | ((info: Parameters<HttpResponseResolver<{ id: string }, PrepTimeInput>>[0]) => Promise<DeliveryOrder> | DeliveryOrder), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, PrepTimeInput>('*/delivery-orders/:id/prep-time', async (info: Parameters<HttpResponseResolver<{ id: string }, PrepTimeInput>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getSetPrepTimeResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeliveryOrderQrMockHandler = (overrideResponse?: QrResponse | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<QrResponse> | QrResponse), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/delivery-orders/:id/qr', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getDeliveryOrderQrResponseMock(),
      { status: 200
      })
  }, options)
}

export const getSetStatusMockHandler = (overrideResponse?: DeliveryOrder | ((info: Parameters<HttpResponseResolver<{ id: string }, StatusInput>>[0]) => Promise<DeliveryOrder> | DeliveryOrder), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, StatusInput>('*/delivery-orders/:id/status', async (info: Parameters<HttpResponseResolver<{ id: string }, StatusInput>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getSetStatusResponseMock(),
      { status: 200
      })
  }, options)
}

export const getSetAcceptingMockHandler = (overrideResponse?: BranchDeliverySettings | ((info: Parameters<HttpResponseResolver<PathParams, AcceptingInput>>[0]) => Promise<BranchDeliverySettings> | BranchDeliverySettings), options?: RequestHandlerOptions) => {
  return http.post<PathParams, AcceptingInput>('*/delivery/accepting', async (info: Parameters<HttpResponseResolver<PathParams, AcceptingInput>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getSetAcceptingResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListChannelAddonOverridesMockHandler = (overrideResponse?: ChannelAddonOverride[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<ChannelAddonOverride[]> | ChannelAddonOverride[]), options?: RequestHandlerOptions) => {
  return http.get('*/delivery/channel-addon-overrides', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListChannelAddonOverridesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUpsertChannelAddonOverrideMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver<PathParams, ChannelAddonOverrideInput>>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.put<PathParams, ChannelAddonOverrideInput>('*/delivery/channel-addon-overrides', async (info: Parameters<HttpResponseResolver<PathParams, ChannelAddonOverrideInput>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getDeleteChannelAddonOverrideMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.delete('*/delivery/channel-addon-overrides', async (info: Parameters<HttpResponseResolver>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getListChannelOverridesMockHandler = (overrideResponse?: ChannelMenuOverride[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<ChannelMenuOverride[]> | ChannelMenuOverride[]), options?: RequestHandlerOptions) => {
  return http.get('*/delivery/channel-overrides', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListChannelOverridesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUpsertChannelOverrideMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver<PathParams, ChannelOverrideInput>>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.put<PathParams, ChannelOverrideInput>('*/delivery/channel-overrides', async (info: Parameters<HttpResponseResolver<PathParams, ChannelOverrideInput>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getDeleteChannelOverrideMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.delete('*/delivery/channel-overrides', async (info: Parameters<HttpResponseResolver>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getGetBranchSettingsMockHandler = (overrideResponse?: BranchDeliverySettings | ((info: Parameters<HttpResponseResolver>[0]) => Promise<BranchDeliverySettings> | BranchDeliverySettings), options?: RequestHandlerOptions) => {
  return http.get('*/delivery/settings', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetBranchSettingsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutBranchSettingsMockHandler = (overrideResponse?: BranchDeliverySettings | ((info: Parameters<HttpResponseResolver<PathParams, BranchSettingsInput>>[0]) => Promise<BranchDeliverySettings> | BranchDeliverySettings), options?: RequestHandlerOptions) => {
  return http.put<PathParams, BranchSettingsInput>('*/delivery/settings', async (info: Parameters<HttpResponseResolver<PathParams, BranchSettingsInput>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutBranchSettingsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListZonesMockHandler = (overrideResponse?: DeliveryZone[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<DeliveryZone[]> | DeliveryZone[]), options?: RequestHandlerOptions) => {
  return http.get('*/delivery/zones', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListZonesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateZoneMockHandler = (overrideResponse?: DeliveryZone | ((info: Parameters<HttpResponseResolver<PathParams, ZoneInput>>[0]) => Promise<DeliveryZone> | DeliveryZone), options?: RequestHandlerOptions) => {
  return http.post<PathParams, ZoneInput>('*/delivery/zones', async (info: Parameters<HttpResponseResolver<PathParams, ZoneInput>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateZoneResponseMock(),
      { status: 201
      })
  }, options)
}

export const getDeleteZoneMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/delivery/zones/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getUpdateZoneMockHandler = (overrideResponse?: DeliveryZone | ((info: Parameters<HttpResponseResolver<{ id: string }, ZoneInput>>[0]) => Promise<DeliveryZone> | DeliveryZone), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, ZoneInput>('*/delivery/zones/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, ZoneInput>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdateZoneResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListDevicesMockHandler = (overrideResponse?: Device[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<Device[]> | Device[]), options?: RequestHandlerOptions) => {
  return http.get('*/devices', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListDevicesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListCodesMockHandler = (overrideResponse?: ActivationCode[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<ActivationCode[]> | ActivationCode[]), options?: RequestHandlerOptions) => {
  return http.get('*/devices/activation-codes', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListCodesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateCodeMockHandler = (overrideResponse?: ActivationCode | ((info: Parameters<HttpResponseResolver<PathParams, CreateActivationCodeRequest>>[0]) => Promise<ActivationCode> | ActivationCode), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateActivationCodeRequest>('*/devices/activation-codes', async (info: Parameters<HttpResponseResolver<PathParams, CreateActivationCodeRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateCodeResponseMock(),
      { status: 201
      })
  }, options)
}

export const getRevokeCodeMockHandler = (overrideResponse?: ActivationCode | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<ActivationCode> | ActivationCode), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }>('*/devices/activation-codes/:id/revoke', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getRevokeCodeResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListClientVersionsMockHandler = (overrideResponse?: ClientSeen[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<ClientSeen[]> | ClientSeen[]), options?: RequestHandlerOptions) => {
  return http.get('*/devices/client-versions', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListClientVersionsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeviceSnapshotMockHandler = (overrideResponse?: DeviceSnapshot200 | ((info: Parameters<HttpResponseResolver>[0]) => Promise<DeviceSnapshot200> | DeviceSnapshot200), options?: RequestHandlerOptions) => {
  return http.get('*/devices/me/authz-snapshot', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getDeviceSnapshotResponseMock(),
      { status: 200
      })
  }, options)
}

export const getMintCredentialMockHandler = (overrideResponse?: DeviceCredential | ((info: Parameters<HttpResponseResolver>[0]) => Promise<DeviceCredential> | DeviceCredential), options?: RequestHandlerOptions) => {
  return http.post('*/devices/me/credential', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getMintCredentialResponseMock(),
      { status: 201
      })
  }, options)
}

export const getRegisterDeviceMockHandler = (overrideResponse?: Device | ((info: Parameters<HttpResponseResolver<PathParams, RegisterDeviceRequest>>[0]) => Promise<Device> | Device), options?: RequestHandlerOptions) => {
  return http.post<PathParams, RegisterDeviceRequest>('*/devices/register', async (info: Parameters<HttpResponseResolver<PathParams, RegisterDeviceRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getRegisterDeviceResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUpdateDeviceMockHandler = (overrideResponse?: Device | ((info: Parameters<HttpResponseResolver<{ id: string }, UpdateDeviceRequest>>[0]) => Promise<Device> | Device), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, UpdateDeviceRequest>('*/devices/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, UpdateDeviceRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdateDeviceResponseMock(),
      { status: 200
      })
  }, options)
}

export const getResetCredentialSeenMockHandler = (overrideResponse?: Device | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<Device> | Device), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }>('*/devices/:id/credential-seen/reset', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getResetCredentialSeenResponseMock(),
      { status: 200
      })
  }, options)
}

export const getStartUploadMockHandler = (overrideResponse?: UploadStarted | ((info: Parameters<HttpResponseResolver<PathParams, StartUpload>>[0]) => Promise<UploadStarted> | UploadStarted), options?: RequestHandlerOptions) => {
  return http.post<PathParams, StartUpload>('*/diag/uploads', async (info: Parameters<HttpResponseResolver<PathParams, StartUpload>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getStartUploadResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUploadStatusMockHandler = (overrideResponse?: UploadProgress | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<UploadProgress> | UploadProgress), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/diag/uploads/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUploadStatusResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutChunkMockHandler = (overrideResponse?: PutChunk200 | ((info: Parameters<HttpResponseResolver<{ id: string }, Blob>>[0]) => Promise<PutChunk200> | PutChunk200), options?: RequestHandlerOptions) => {
  return http.put<{ id: string }, Blob>('*/diag/uploads/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, Blob>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutChunkResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCompleteUploadMockHandler = (overrideResponse?: UploadDone | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<UploadDone> | UploadDone), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }>('*/diag/uploads/:id/complete', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCompleteUploadResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListDiscountsMockHandler = (overrideResponse?: Discount[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<Discount[]> | Discount[]), options?: RequestHandlerOptions) => {
  return http.get('*/discounts', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListDiscountsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateDiscountMockHandler = (overrideResponse?: Discount | ((info: Parameters<HttpResponseResolver<PathParams, CreateDiscountRequest>>[0]) => Promise<Discount> | Discount), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateDiscountRequest>('*/discounts', async (info: Parameters<HttpResponseResolver<PathParams, CreateDiscountRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateDiscountResponseMock(),
      { status: 201
      })
  }, options)
}

export const getDeleteDiscountMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/discounts/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getUpdateDiscountMockHandler = (overrideResponse?: Discount | ((info: Parameters<HttpResponseResolver<{ id: string }, UpdateDiscountRequest>>[0]) => Promise<Discount> | Discount), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, UpdateDiscountRequest>('*/discounts/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, UpdateDiscountRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdateDiscountResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListDosePresetsMockHandler = (overrideResponse?: DosePreset[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<DosePreset[]> | DosePreset[]), options?: RequestHandlerOptions) => {
  return http.get('*/dose-presets', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListDosePresetsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getRenderPdfMockHandler = (overrideResponse?: Blob | ((info: Parameters<HttpResponseResolver<PathParams, PrintDoc>>[0]) => Promise<Blob> | Blob), options?: RequestHandlerOptions) => {
  return http.post<PathParams, PrintDoc>('*/exports/pdf', async (info: Parameters<HttpResponseResolver<PathParams, PrintDoc>>[0]) => {

  const binaryBody = overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getRenderPdfResponseMock();
    return new HttpResponse(binaryBody,
      { status: 200,
        headers: { 'Content-Type': 'application/pdf' }
      })
  }, options)
}

export const getSaveLayoutMockHandler = (overrideResponse?: FloorTable[] | ((info: Parameters<HttpResponseResolver<PathParams, SaveLayoutRequest>>[0]) => Promise<FloorTable[]> | FloorTable[]), options?: RequestHandlerOptions) => {
  return http.put<PathParams, SaveLayoutRequest>('*/floor/layout', async (info: Parameters<HttpResponseResolver<PathParams, SaveLayoutRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getSaveLayoutResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListSectionsMockHandler = (overrideResponse?: FloorSection[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<FloorSection[]> | FloorSection[]), options?: RequestHandlerOptions) => {
  return http.get('*/floor/sections', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListSectionsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateSectionMockHandler = (overrideResponse?: FloorSection | ((info: Parameters<HttpResponseResolver<PathParams, CreateSectionRequest>>[0]) => Promise<FloorSection> | FloorSection), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateSectionRequest>('*/floor/sections', async (info: Parameters<HttpResponseResolver<PathParams, CreateSectionRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateSectionResponseMock(),
      { status: 201
      })
  }, options)
}

export const getDeleteSectionMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/floor/sections/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getUpdateSectionMockHandler = (overrideResponse?: FloorSection | ((info: Parameters<HttpResponseResolver<{ id: string }, UpdateSectionRequest>>[0]) => Promise<FloorSection> | FloorSection), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, UpdateSectionRequest>('*/floor/sections/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, UpdateSectionRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdateSectionResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListFloorTablesMockHandler = (overrideResponse?: FloorTable[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<FloorTable[]> | FloorTable[]), options?: RequestHandlerOptions) => {
  return http.get('*/floor/tables', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListFloorTablesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateFloorTableMockHandler = (overrideResponse?: FloorTable | ((info: Parameters<HttpResponseResolver<PathParams, CreateFloorTableRequest>>[0]) => Promise<FloorTable> | FloorTable), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateFloorTableRequest>('*/floor/tables', async (info: Parameters<HttpResponseResolver<PathParams, CreateFloorTableRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateFloorTableResponseMock(),
      { status: 201
      })
  }, options)
}

export const getSwapTablesMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<PathParams, SwapTablesRequest>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.post<PathParams, SwapTablesRequest>('*/floor/tables/swap', async (info: Parameters<HttpResponseResolver<PathParams, SwapTablesRequest>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getDeleteFloorTableMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/floor/tables/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getUpdateFloorTableMockHandler = (overrideResponse?: FloorTable | ((info: Parameters<HttpResponseResolver<{ id: string }, UpdateFloorTableRequest>>[0]) => Promise<FloorTable> | FloorTable), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, UpdateFloorTableRequest>('*/floor/tables/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, UpdateFloorTableRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdateFloorTableResponseMock(),
      { status: 200
      })
  }, options)
}

export const getClearTableMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }, ClearTableRequest>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, ClearTableRequest>('*/floor/tables/:id/clear', async (info: Parameters<HttpResponseResolver<{ id: string }, ClearTableRequest>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getTableHistoryMockHandler = (overrideResponse?: TableHistory | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<TableHistory> | TableHistory), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/floor/tables/:id/history', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getTableHistoryResponseMock(),
      { status: 200
      })
  }, options)
}

export const getHoldTableMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }, HoldTableRequest>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, HoldTableRequest>('*/floor/tables/:id/hold', async (info: Parameters<HttpResponseResolver<{ id: string }, HoldTableRequest>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getReleaseTableMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }, ReleaseTableRequest>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, ReleaseTableRequest>('*/floor/tables/:id/release', async (info: Parameters<HttpResponseResolver<{ id: string }, ReleaseTableRequest>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getListFloorTransfersMockHandler = (overrideResponse?: TransfersSyncResponse | ((info: Parameters<HttpResponseResolver>[0]) => Promise<TransfersSyncResponse> | TransfersSyncResponse), options?: RequestHandlerOptions) => {
  return http.get('*/floor/transfers', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListFloorTransfersResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateFloorTransferMockHandler = (overrideResponse?: TransferView | ((info: Parameters<HttpResponseResolver<PathParams, CreateFloorTransferRequest>>[0]) => Promise<TransferView> | TransferView), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateFloorTransferRequest>('*/floor/transfers', async (info: Parameters<HttpResponseResolver<PathParams, CreateFloorTransferRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateFloorTransferResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCancelTransferMockHandler = (overrideResponse?: TransferView | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<TransferView> | TransferView), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }>('*/floor/transfers/:id/cancel', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCancelTransferResponseMock(),
      { status: 200
      })
  }, options)
}

export const getFulfillTransferMockHandler = (overrideResponse?: TransferView | ((info: Parameters<HttpResponseResolver<{ id: string }, FulfillTransferRequest>>[0]) => Promise<TransferView> | TransferView), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, FulfillTransferRequest>('*/floor/transfers/:id/fulfill', async (info: Parameters<HttpResponseResolver<{ id: string }, FulfillTransferRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getFulfillTransferResponseMock(),
      { status: 200
      })
  }, options)
}

export const getMarginWatchMockHandler = (overrideResponse?: MarginWatch | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<MarginWatch> | MarginWatch), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/insights/branches/:branchId/margin-watch', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getMarginWatchResponseMock(),
      { status: 200
      })
  }, options)
}

export const getMenuMarginLedgerMockHandler = (overrideResponse?: MarginLedgerReport | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<MarginLedgerReport> | MarginLedgerReport), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/insights/branches/:branchId/menu-margin', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getMenuMarginLedgerResponseMock(),
      { status: 200
      })
  }, options)
}

export const getRepricingMockHandler = (overrideResponse?: RepricingReport | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<RepricingReport> | RepricingReport), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/insights/branches/:branchId/repricing', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getRepricingResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListDecisionsMockHandler = (overrideResponse?: DecisionOut[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<DecisionOut[]> | DecisionOut[]), options?: RequestHandlerOptions) => {
  return http.get('*/insights/decisions', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListDecisionsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateDecisionMockHandler = (overrideResponse?: DecisionOut | ((info: Parameters<HttpResponseResolver<PathParams, CreateDecisionRequest>>[0]) => Promise<DecisionOut> | DecisionOut), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateDecisionRequest>('*/insights/decisions', async (info: Parameters<HttpResponseResolver<PathParams, CreateDecisionRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateDecisionResponseMock(),
      { status: 201
      })
  }, options)
}

export const getGetMarginTargetsMockHandler = (overrideResponse?: MarginTargets | ((info: Parameters<HttpResponseResolver>[0]) => Promise<MarginTargets> | MarginTargets), options?: RequestHandlerOptions) => {
  return http.get('*/insights/margin-target', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetMarginTargetsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutMarginTargetMockHandler = (overrideResponse?: MarginTargets | ((info: Parameters<HttpResponseResolver<PathParams, PutTargetRequest>>[0]) => Promise<MarginTargets> | MarginTargets), options?: RequestHandlerOptions) => {
  return http.put<PathParams, PutTargetRequest>('*/insights/margin-target', async (info: Parameters<HttpResponseResolver<PathParams, PutTargetRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutMarginTargetResponseMock(),
      { status: 200
      })
  }, options)
}

export const getAnalyticsOrdersMockHandler = (overrideResponse?: AnalyticsResponse | ((info: Parameters<HttpResponseResolver>[0]) => Promise<AnalyticsResponse> | AnalyticsResponse), options?: RequestHandlerOptions) => {
  return http.get('*/integrations/analytics/orders', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getAnalyticsOrdersResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListCredentialsMockHandler = (overrideResponse?: CredentialSummary[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<CredentialSummary[]> | CredentialSummary[]), options?: RequestHandlerOptions) => {
  return http.get('*/integrations/credentials', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListCredentialsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateCredentialMockHandler = (overrideResponse?: CredentialWithSecret | ((info: Parameters<HttpResponseResolver<PathParams, CreateCredentialRequest>>[0]) => Promise<CredentialWithSecret> | CredentialWithSecret), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateCredentialRequest>('*/integrations/credentials', async (info: Parameters<HttpResponseResolver<PathParams, CreateCredentialRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateCredentialResponseMock(),
      { status: 201
      })
  }, options)
}

export const getRevokeCredentialMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/integrations/credentials/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getRotateCredentialMockHandler = (overrideResponse?: CredentialWithSecret | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<CredentialWithSecret> | CredentialWithSecret), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }>('*/integrations/credentials/:id/rotate', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getRotateCredentialResponseMock(),
      { status: 200
      })
  }, options)
}

export const getRegisterReleaseMockHandler = (overrideResponse?: RegisteredRelease | ((info: Parameters<HttpResponseResolver<PathParams, RegisterRelease>>[0]) => Promise<RegisteredRelease> | RegisteredRelease), options?: RequestHandlerOptions) => {
  return http.post<PathParams, RegisterRelease>('*/internal/diag/releases', async (info: Parameters<HttpResponseResolver<PathParams, RegisterRelease>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getRegisterReleaseResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListMovementsMockHandler = (overrideResponse?: StockMovement[] | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<StockMovement[]> | StockMovement[]), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/inventory/branches/:branchId/movements', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListMovementsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListBranchStockMockHandler = (overrideResponse?: BranchStockRow[] | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<BranchStockRow[]> | BranchStockRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/inventory/branches/:branchId/stock', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListBranchStockResponseMock(),
      { status: 200
      })
  }, options)
}

export const getSetParLevelsMockHandler = (overrideResponse?: BranchStockRow | ((info: Parameters<HttpResponseResolver<{ branchId: string; orgIngredientId: string }, SetParRequest>>[0]) => Promise<BranchStockRow> | BranchStockRow), options?: RequestHandlerOptions) => {
  return http.put<{ branchId: string; orgIngredientId: string }, SetParRequest>('*/inventory/branches/:branchId/stock/:orgIngredientId/par', async (info: Parameters<HttpResponseResolver<{ branchId: string; orgIngredientId: string }, SetParRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getSetParLevelsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListTransfersMockHandler = (overrideResponse?: StockTransfer[] | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<StockTransfer[]> | StockTransfer[]), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/inventory/branches/:branchId/transfers', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListTransfersResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListWasteMockHandler = (overrideResponse?: StockMovement[] | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<StockMovement[]> | StockMovement[]), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/inventory/branches/:branchId/waste', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListWasteResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateWasteMockHandler = (overrideResponse?: StockMovement | ((info: Parameters<HttpResponseResolver<{ branchId: string }, CreateWasteRequest>>[0]) => Promise<StockMovement> | StockMovement), options?: RequestHandlerOptions) => {
  return http.post<{ branchId: string }, CreateWasteRequest>('*/inventory/branches/:branchId/waste', async (info: Parameters<HttpResponseResolver<{ branchId: string }, CreateWasteRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateWasteResponseMock(),
      { status: 201
      })
  }, options)
}

export const getListCatalogMockHandler = (overrideResponse?: OrgIngredient[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<OrgIngredient[]> | OrgIngredient[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/inventory/orgs/:orgId/catalog', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListCatalogResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateCatalogItemMockHandler = (overrideResponse?: OrgIngredient | ((info: Parameters<HttpResponseResolver<{ orgId: string }, CreateCatalogItemRequest>>[0]) => Promise<OrgIngredient> | OrgIngredient), options?: RequestHandlerOptions) => {
  return http.post<{ orgId: string }, CreateCatalogItemRequest>('*/inventory/orgs/:orgId/catalog', async (info: Parameters<HttpResponseResolver<{ orgId: string }, CreateCatalogItemRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateCatalogItemResponseMock(),
      { status: 201
      })
  }, options)
}

export const getDeleteCatalogItemMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ orgId: string; id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ orgId: string; id: string }>('*/inventory/orgs/:orgId/catalog/:id', async (info: Parameters<HttpResponseResolver<{ orgId: string; id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getUpdateCatalogItemMockHandler = (overrideResponse?: OrgIngredient | ((info: Parameters<HttpResponseResolver<{ orgId: string; id: string }, UpdateCatalogItemRequest>>[0]) => Promise<OrgIngredient> | OrgIngredient), options?: RequestHandlerOptions) => {
  return http.patch<{ orgId: string; id: string }, UpdateCatalogItemRequest>('*/inventory/orgs/:orgId/catalog/:id', async (info: Parameters<HttpResponseResolver<{ orgId: string; id: string }, UpdateCatalogItemRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdateCatalogItemResponseMock(),
      { status: 200
      })
  }, options)
}

export const getArchiveCatalogItemMockHandler = (overrideResponse?: OrgIngredient | ((info: Parameters<HttpResponseResolver<{ orgId: string; id: string }, ArchiveIngredientRequest | null>>[0]) => Promise<OrgIngredient> | OrgIngredient), options?: RequestHandlerOptions) => {
  return http.post<{ orgId: string; id: string }, ArchiveIngredientRequest | null>('*/inventory/orgs/:orgId/catalog/:id/archive', async (info: Parameters<HttpResponseResolver<{ orgId: string; id: string }, ArchiveIngredientRequest | null>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getArchiveCatalogItemResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUnarchiveCatalogItemMockHandler = (overrideResponse?: OrgIngredient | ((info: Parameters<HttpResponseResolver<{ orgId: string; id: string }>>[0]) => Promise<OrgIngredient> | OrgIngredient), options?: RequestHandlerOptions) => {
  return http.post<{ orgId: string; id: string }>('*/inventory/orgs/:orgId/catalog/:id/unarchive', async (info: Parameters<HttpResponseResolver<{ orgId: string; id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUnarchiveCatalogItemResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetCatalogItemUsageMockHandler = (overrideResponse?: IngredientUsage | ((info: Parameters<HttpResponseResolver<{ orgId: string; id: string }>>[0]) => Promise<IngredientUsage> | IngredientUsage), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string; id: string }>('*/inventory/orgs/:orgId/catalog/:id/usage', async (info: Parameters<HttpResponseResolver<{ orgId: string; id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetCatalogItemUsageResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListIngredientCategoriesMockHandler = (overrideResponse?: IngredientCategory[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<IngredientCategory[]> | IngredientCategory[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/inventory/orgs/:orgId/categories', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListIngredientCategoriesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateIngredientCategoryMockHandler = (overrideResponse?: IngredientCategory | ((info: Parameters<HttpResponseResolver<{ orgId: string }, CreateIngredientCategoryRequest>>[0]) => Promise<IngredientCategory> | IngredientCategory), options?: RequestHandlerOptions) => {
  return http.post<{ orgId: string }, CreateIngredientCategoryRequest>('*/inventory/orgs/:orgId/categories', async (info: Parameters<HttpResponseResolver<{ orgId: string }, CreateIngredientCategoryRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateIngredientCategoryResponseMock(),
      { status: 201
      })
  }, options)
}

export const getDeleteIngredientCategoryMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ orgId: string; id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ orgId: string; id: string }>('*/inventory/orgs/:orgId/categories/:id', async (info: Parameters<HttpResponseResolver<{ orgId: string; id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getUpdateIngredientCategoryMockHandler = (overrideResponse?: IngredientCategory | ((info: Parameters<HttpResponseResolver<{ orgId: string; id: string }, UpdateIngredientCategoryRequest>>[0]) => Promise<IngredientCategory> | IngredientCategory), options?: RequestHandlerOptions) => {
  return http.patch<{ orgId: string; id: string }, UpdateIngredientCategoryRequest>('*/inventory/orgs/:orgId/categories/:id', async (info: Parameters<HttpResponseResolver<{ orgId: string; id: string }, UpdateIngredientCategoryRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdateIngredientCategoryResponseMock(),
      { status: 200
      })
  }, options)
}

export const getInTransitMockHandler = (overrideResponse?: InTransitReport | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<InTransitReport> | InTransitReport), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/inventory/orgs/:orgId/in-transit', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getInTransitResponseMock(),
      { status: 200
      })
  }, options)
}

export const getInternalChargesMockHandler = (overrideResponse?: InternalChargeRow[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<InternalChargeRow[]> | InternalChargeRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/inventory/orgs/:orgId/internal-charges', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getInternalChargesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetInventorySettingsMockHandler = (overrideResponse?: OrgInventorySettings | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<OrgInventorySettings> | OrgInventorySettings), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/inventory/orgs/:orgId/settings', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetInventorySettingsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUpdateInventorySettingsMockHandler = (overrideResponse?: OrgInventorySettings | ((info: Parameters<HttpResponseResolver<{ orgId: string }, UpdateInventorySettingsRequest>>[0]) => Promise<OrgInventorySettings> | OrgInventorySettings), options?: RequestHandlerOptions) => {
  return http.put<{ orgId: string }, UpdateInventorySettingsRequest>('*/inventory/orgs/:orgId/settings', async (info: Parameters<HttpResponseResolver<{ orgId: string }, UpdateInventorySettingsRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdateInventorySettingsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListTransferDifferenceReviewsMockHandler = (overrideResponse?: TransferDifference[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<TransferDifference[]> | TransferDifference[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/inventory/orgs/:orgId/transfer-difference-reviews', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListTransferDifferenceReviewsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getTransferDifferencesMockHandler = (overrideResponse?: TransferDifferenceRow[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<TransferDifferenceRow[]> | TransferDifferenceRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/inventory/orgs/:orgId/transfer-differences', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getTransferDifferencesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getTransferLocationsMockHandler = (overrideResponse?: TransferLocation[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<TransferLocation[]> | TransferLocation[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/inventory/orgs/:orgId/transfer-locations', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getTransferLocationsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getResolveTransferDifferenceMockHandler = (overrideResponse?: TransferDifference | ((info: Parameters<HttpResponseResolver<{ lineId: string }, ResolveDifferenceRequest>>[0]) => Promise<TransferDifference> | TransferDifference), options?: RequestHandlerOptions) => {
  return http.post<{ lineId: string }, ResolveDifferenceRequest>('*/inventory/transfer-lines/:lineId/resolve', async (info: Parameters<HttpResponseResolver<{ lineId: string }, ResolveDifferenceRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getResolveTransferDifferenceResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateTransferMockHandler = (overrideResponse?: StockTransfer | ((info: Parameters<HttpResponseResolver<PathParams, CreateTransferRequest>>[0]) => Promise<StockTransfer> | StockTransfer), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateTransferRequest>('*/inventory/transfers', async (info: Parameters<HttpResponseResolver<PathParams, CreateTransferRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateTransferResponseMock(),
      { status: 201
      })
  }, options)
}

export const getGetTransferMockHandler = (overrideResponse?: StockTransfer | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<StockTransfer> | StockTransfer), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/inventory/transfers/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetTransferResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUpdateTransferMockHandler = (overrideResponse?: StockTransfer | ((info: Parameters<HttpResponseResolver<{ id: string }, UpdateTransferRequest>>[0]) => Promise<StockTransfer> | StockTransfer), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, UpdateTransferRequest>('*/inventory/transfers/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, UpdateTransferRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdateTransferResponseMock(),
      { status: 200
      })
  }, options)
}

export const getAcceptTransferMockHandler = (overrideResponse?: StockTransfer | ((info: Parameters<HttpResponseResolver<{ id: string }, AcceptTransferRequest>>[0]) => Promise<StockTransfer> | StockTransfer), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, AcceptTransferRequest>('*/inventory/transfers/:id/accept', async (info: Parameters<HttpResponseResolver<{ id: string }, AcceptTransferRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getAcceptTransferResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCancelStockTransferMockHandler = (overrideResponse?: StockTransfer | ((info: Parameters<HttpResponseResolver<{ id: string }, CloseTransferRequest>>[0]) => Promise<StockTransfer> | StockTransfer), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, CloseTransferRequest>('*/inventory/transfers/:id/cancel', async (info: Parameters<HttpResponseResolver<{ id: string }, CloseTransferRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCancelStockTransferResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCloseTransferMockHandler = (overrideResponse?: StockTransfer | ((info: Parameters<HttpResponseResolver<{ id: string }, CloseTransferRequest>>[0]) => Promise<StockTransfer> | StockTransfer), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, CloseTransferRequest>('*/inventory/transfers/:id/close', async (info: Parameters<HttpResponseResolver<{ id: string }, CloseTransferRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCloseTransferResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeclineTransferMockHandler = (overrideResponse?: StockTransfer | ((info: Parameters<HttpResponseResolver<{ id: string }, CloseTransferRequest>>[0]) => Promise<StockTransfer> | StockTransfer), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, CloseTransferRequest>('*/inventory/transfers/:id/decline', async (info: Parameters<HttpResponseResolver<{ id: string }, CloseTransferRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getDeclineTransferResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDispatchTransferMockHandler = (overrideResponse?: StockTransfer | ((info: Parameters<HttpResponseResolver<{ id: string }, DispatchTransferRequest | null>>[0]) => Promise<StockTransfer> | StockTransfer), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, DispatchTransferRequest | null>('*/inventory/transfers/:id/dispatch', async (info: Parameters<HttpResponseResolver<{ id: string }, DispatchTransferRequest | null>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getDispatchTransferResponseMock(),
      { status: 200
      })
  }, options)
}

export const getReceiveTransferMockHandler = (overrideResponse?: StockTransfer | ((info: Parameters<HttpResponseResolver<{ id: string }, ReceiveTransferRequest>>[0]) => Promise<StockTransfer> | StockTransfer), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, ReceiveTransferRequest>('*/inventory/transfers/:id/receive', async (info: Parameters<HttpResponseResolver<{ id: string }, ReceiveTransferRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getReceiveTransferResponseMock(),
      { status: 200
      })
  }, options)
}

export const getReplenishmentMockHandler = (overrideResponse?: ReplenishmentRow[] | ((info: Parameters<HttpResponseResolver<{ warehouseId: string }>>[0]) => Promise<ReplenishmentRow[]> | ReplenishmentRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ warehouseId: string }>('*/inventory/warehouses/:warehouseId/replenishment', async (info: Parameters<HttpResponseResolver<{ warehouseId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getReplenishmentResponseMock(),
      { status: 200
      })
  }, options)
}

export const getRecordWasteMockHandler = (overrideResponse?: WasteRecorded | ((info: Parameters<HttpResponseResolver<PathParams, RecordWasteRequest>>[0]) => Promise<WasteRecorded> | WasteRecorded), options?: RequestHandlerOptions) => {
  return http.post<PathParams, RecordWasteRequest>('*/inventory/waste', async (info: Parameters<HttpResponseResolver<PathParams, RecordWasteRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getRecordWasteResponseMock(),
      { status: 200
      })
  }, options)
}

export const getSendCartMockHandler = (overrideResponse?: CartSent | ((info: Parameters<HttpResponseResolver<PathParams, SendCartRequest>>[0]) => Promise<CartSent> | CartSent), options?: RequestHandlerOptions) => {
  return http.post<PathParams, SendCartRequest>('*/kitchen/cart-sends', async (info: Parameters<HttpResponseResolver<PathParams, SendCartRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getSendCartResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBumpMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ itemId: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.post<{ itemId: string }>('*/kitchen/items/:itemId/bump', async (info: Parameters<HttpResponseResolver<{ itemId: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getUnbumpMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ itemId: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.post<{ itemId: string }>('*/kitchen/items/:itemId/unbump', async (info: Parameters<HttpResponseResolver<{ itemId: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getFeedMockHandler = (overrideResponse?: KitchenTicketView[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<KitchenTicketView[]> | KitchenTicketView[]), options?: RequestHandlerOptions) => {
  return http.get('*/kitchen/orders', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getFeedResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListRoutesMockHandler = (overrideResponse?: StationRoutes | ((info: Parameters<HttpResponseResolver>[0]) => Promise<StationRoutes> | StationRoutes), options?: RequestHandlerOptions) => {
  return http.get('*/kitchen/routes', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListRoutesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutCategoryRouteMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<PathParams, CategoryRouteInput>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.put<PathParams, CategoryRouteInput>('*/kitchen/routes/category', async (info: Parameters<HttpResponseResolver<PathParams, CategoryRouteInput>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getDeleteCategoryRouteMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete('*/kitchen/routes/category', async (info: Parameters<HttpResponseResolver>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getPutItemRouteMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<PathParams, ItemRouteInput>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.put<PathParams, ItemRouteInput>('*/kitchen/routes/item', async (info: Parameters<HttpResponseResolver<PathParams, ItemRouteInput>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getDeleteItemRouteMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete('*/kitchen/routes/item', async (info: Parameters<HttpResponseResolver>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getGetRoutingModeMockHandler = (overrideResponse?: RoutingModeResponse | ((info: Parameters<HttpResponseResolver>[0]) => Promise<RoutingModeResponse> | RoutingModeResponse), options?: RequestHandlerOptions) => {
  return http.get('*/kitchen/routing-mode', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetRoutingModeResponseMock(),
      { status: 200
      })
  }, options)
}

export const getSetRoutingModeMockHandler = (overrideResponse?: RoutingModeResponse | ((info: Parameters<HttpResponseResolver<PathParams, SetRoutingModeRequest>>[0]) => Promise<RoutingModeResponse> | RoutingModeResponse), options?: RequestHandlerOptions) => {
  return http.put<PathParams, SetRoutingModeRequest>('*/kitchen/routing-mode', async (info: Parameters<HttpResponseResolver<PathParams, SetRoutingModeRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getSetRoutingModeResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListStationsMockHandler = (overrideResponse?: KitchenStation[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<KitchenStation[]> | KitchenStation[]), options?: RequestHandlerOptions) => {
  return http.get('*/kitchen/stations', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListStationsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateStationMockHandler = (overrideResponse?: KitchenStation | ((info: Parameters<HttpResponseResolver<PathParams, CreateStationRequest>>[0]) => Promise<KitchenStation> | KitchenStation), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateStationRequest>('*/kitchen/stations', async (info: Parameters<HttpResponseResolver<PathParams, CreateStationRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateStationResponseMock(),
      { status: 201
      })
  }, options)
}

export const getDeleteStationMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/kitchen/stations/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getUpdateStationMockHandler = (overrideResponse?: KitchenStation | ((info: Parameters<HttpResponseResolver<{ id: string }, UpdateStationRequest>>[0]) => Promise<KitchenStation> | KitchenStation), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, UpdateStationRequest>('*/kitchen/stations/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, UpdateStationRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdateStationResponseMock(),
      { status: 200
      })
  }, options)
}

export const getLoyaltyAdjustMockHandler = (overrideResponse?: MemberView | ((info: Parameters<HttpResponseResolver<PathParams, AdjustRequest>>[0]) => Promise<MemberView> | MemberView), options?: RequestHandlerOptions) => {
  return http.post<PathParams, AdjustRequest>('*/loyalty/adjust', async (info: Parameters<HttpResponseResolver<PathParams, AdjustRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getLoyaltyAdjustResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetLoyaltyAnalyticsMockHandler = (overrideResponse?: LoyaltyAnalytics | ((info: Parameters<HttpResponseResolver>[0]) => Promise<LoyaltyAnalytics> | LoyaltyAnalytics), options?: RequestHandlerOptions) => {
  return http.get('*/loyalty/analytics', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetLoyaltyAnalyticsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getLoyaltyAwardMockHandler = (overrideResponse?: AwardResult | ((info: Parameters<HttpResponseResolver<PathParams, AwardRequest>>[0]) => Promise<AwardResult> | AwardResult), options?: RequestHandlerOptions) => {
  return http.post<PathParams, AwardRequest>('*/loyalty/award', async (info: Parameters<HttpResponseResolver<PathParams, AwardRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getLoyaltyAwardResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetLoyaltyBehaviorMockHandler = (overrideResponse?: LoyaltyBehavior | ((info: Parameters<HttpResponseResolver>[0]) => Promise<LoyaltyBehavior> | LoyaltyBehavior), options?: RequestHandlerOptions) => {
  return http.get('*/loyalty/behavior', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetLoyaltyBehaviorResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPreviewLoyaltyBirthdayMessageMockHandler = (overrideResponse?: BirthdayPreview | ((info: Parameters<HttpResponseResolver<PathParams, LoyaltySettings>>[0]) => Promise<BirthdayPreview> | BirthdayPreview), options?: RequestHandlerOptions) => {
  return http.post<PathParams, LoyaltySettings>('*/loyalty/birthday-preview', async (info: Parameters<HttpResponseResolver<PathParams, LoyaltySettings>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPreviewLoyaltyBirthdayMessageResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListLoyaltyBroadcastsMockHandler = (overrideResponse?: BroadcastsPage | ((info: Parameters<HttpResponseResolver>[0]) => Promise<BroadcastsPage> | BroadcastsPage), options?: RequestHandlerOptions) => {
  return http.get('*/loyalty/broadcasts', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListLoyaltyBroadcastsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateLoyaltyBroadcastMockHandler = (overrideResponse?: Broadcast | ((info: Parameters<HttpResponseResolver<PathParams, BroadcastInput>>[0]) => Promise<Broadcast> | Broadcast), options?: RequestHandlerOptions) => {
  return http.post<PathParams, BroadcastInput>('*/loyalty/broadcasts', async (info: Parameters<HttpResponseResolver<PathParams, BroadcastInput>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateLoyaltyBroadcastResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCountLoyaltyBroadcastAudienceMockHandler = (overrideResponse?: AudienceCount | ((info: Parameters<HttpResponseResolver<PathParams, AudienceRequest>>[0]) => Promise<AudienceCount> | AudienceCount), options?: RequestHandlerOptions) => {
  return http.post<PathParams, AudienceRequest>('*/loyalty/broadcasts/audience', async (info: Parameters<HttpResponseResolver<PathParams, AudienceRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCountLoyaltyBroadcastAudienceResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetLoyaltyBroadcastMockHandler = (overrideResponse?: Broadcast | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<Broadcast> | Broadcast), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/loyalty/broadcasts/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetLoyaltyBroadcastResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCancelLoyaltyBroadcastMockHandler = (overrideResponse?: Broadcast | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<Broadcast> | Broadcast), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }>('*/loyalty/broadcasts/:id/cancel', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCancelLoyaltyBroadcastResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetLoyaltyCampaignEffectivenessMockHandler = (overrideResponse?: CampaignEffectiveness | ((info: Parameters<HttpResponseResolver>[0]) => Promise<CampaignEffectiveness> | CampaignEffectiveness), options?: RequestHandlerOptions) => {
  return http.get('*/loyalty/campaign-effectiveness', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetLoyaltyCampaignEffectivenessResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetLoyaltyCardDesignMockHandler = (overrideResponse?: CardDesignView | ((info: Parameters<HttpResponseResolver>[0]) => Promise<CardDesignView> | CardDesignView), options?: RequestHandlerOptions) => {
  return http.get('*/loyalty/card-design', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetLoyaltyCardDesignResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutLoyaltyCardDesignMockHandler = (overrideResponse?: CardDesignView | ((info: Parameters<HttpResponseResolver<PathParams, PutCardDesign>>[0]) => Promise<CardDesignView> | CardDesignView), options?: RequestHandlerOptions) => {
  return http.put<PathParams, PutCardDesign>('*/loyalty/card-design', async (info: Parameters<HttpResponseResolver<PathParams, PutCardDesign>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutLoyaltyCardDesignResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutLoyaltyCardEndorsementMockHandler = (overrideResponse?: CardDesignView | ((info: Parameters<HttpResponseResolver<PathParams, PutCardEndorsement>>[0]) => Promise<CardDesignView> | CardDesignView), options?: RequestHandlerOptions) => {
  return http.put<PathParams, PutCardEndorsement>('*/loyalty/card-design/endorsement', async (info: Parameters<HttpResponseResolver<PathParams, PutCardEndorsement>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutLoyaltyCardEndorsementResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPreviewLoyaltyCardDesignMockHandler = (overrideResponse?: Blob | ((info: Parameters<HttpResponseResolver<PathParams, CardPreviewRequest>>[0]) => Promise<Blob> | Blob), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CardPreviewRequest>('*/loyalty/card-design/preview', async (info: Parameters<HttpResponseResolver<PathParams, CardPreviewRequest>>[0]) => {

  const binaryBody = overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPreviewLoyaltyCardDesignResponseMock();
    return new HttpResponse(binaryBody,
      { status: 200,
        headers: { 'Content-Type': 'image/png' }
      })
  }, options)
}

export const getPublishLoyaltyCardDesignMockHandler = (overrideResponse?: CardDesignView | ((info: Parameters<HttpResponseResolver>[0]) => Promise<CardDesignView> | CardDesignView), options?: RequestHandlerOptions) => {
  return http.post('*/loyalty/card-design/publish', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPublishLoyaltyCardDesignResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUnpublishLoyaltyCardDesignMockHandler = (overrideResponse?: CardDesignView | ((info: Parameters<HttpResponseResolver>[0]) => Promise<CardDesignView> | CardDesignView), options?: RequestHandlerOptions) => {
  return http.delete('*/loyalty/card-design/published', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUnpublishLoyaltyCardDesignResponseMock(),
      { status: 200
      })
  }, options)
}

export const getLoyaltyCounterBirthdayGiftMockHandler = (overrideResponse?: CounterGiftResult | ((info: Parameters<HttpResponseResolver<PathParams, CounterGiftRequest>>[0]) => Promise<CounterGiftResult> | CounterGiftResult), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CounterGiftRequest>('*/loyalty/counter/birthday-gift', async (info: Parameters<HttpResponseResolver<PathParams, CounterGiftRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getLoyaltyCounterBirthdayGiftResponseMock(),
      { status: 200
      })
  }, options)
}

export const getLoyaltyCounterRedeemMockHandler = (overrideResponse?: CounterResult | ((info: Parameters<HttpResponseResolver<PathParams, CounterRedeemRequest>>[0]) => Promise<CounterResult> | CounterResult), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CounterRedeemRequest>('*/loyalty/counter/redeem', async (info: Parameters<HttpResponseResolver<PathParams, CounterRedeemRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getLoyaltyCounterRedeemResponseMock(),
      { status: 200
      })
  }, options)
}

export const getLoyaltyCounterStampMockHandler = (overrideResponse?: CounterResult | ((info: Parameters<HttpResponseResolver<PathParams, CounterStampRequest>>[0]) => Promise<CounterResult> | CounterResult), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CounterStampRequest>('*/loyalty/counter/stamp', async (info: Parameters<HttpResponseResolver<PathParams, CounterStampRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getLoyaltyCounterStampResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetLoyaltyEarningItemsMockHandler = (overrideResponse?: EarningItemList | ((info: Parameters<HttpResponseResolver>[0]) => Promise<EarningItemList> | EarningItemList), options?: RequestHandlerOptions) => {
  return http.get('*/loyalty/earning-items', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetLoyaltyEarningItemsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutLoyaltyEarningItemsMockHandler = (overrideResponse?: EarningItemList | ((info: Parameters<HttpResponseResolver<PathParams, PutEarningItems>>[0]) => Promise<EarningItemList> | EarningItemList), options?: RequestHandlerOptions) => {
  return http.put<PathParams, PutEarningItems>('*/loyalty/earning-items', async (info: Parameters<HttpResponseResolver<PathParams, PutEarningItems>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutLoyaltyEarningItemsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetLoyaltyLiabilityTrendMockHandler = (overrideResponse?: LiabilityTrend | ((info: Parameters<HttpResponseResolver>[0]) => Promise<LiabilityTrend> | LiabilityTrend), options?: RequestHandlerOptions) => {
  return http.get('*/loyalty/liability-trend', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetLoyaltyLiabilityTrendResponseMock(),
      { status: 200
      })
  }, options)
}

export const getLoyaltyLookupMockHandler = (overrideResponse?: ScanResult | ((info: Parameters<HttpResponseResolver<PathParams, LookupRequest>>[0]) => Promise<ScanResult> | ScanResult), options?: RequestHandlerOptions) => {
  return http.post<PathParams, LookupRequest>('*/loyalty/lookup', async (info: Parameters<HttpResponseResolver<PathParams, LookupRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getLoyaltyLookupResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListLoyaltyMembersMockHandler = (overrideResponse?: MembersPage | ((info: Parameters<HttpResponseResolver>[0]) => Promise<MembersPage> | MembersPage), options?: RequestHandlerOptions) => {
  return http.get('*/loyalty/members', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListLoyaltyMembersResponseMock(),
      { status: 200
      })
  }, options)
}

export const getQueryLoyaltyMembersMockHandler = (overrideResponse?: CrmMembersPage | ((info: Parameters<HttpResponseResolver<PathParams, MembersQueryRequest>>[0]) => Promise<CrmMembersPage> | CrmMembersPage), options?: RequestHandlerOptions) => {
  return http.post<PathParams, MembersQueryRequest>('*/loyalty/members/query', async (info: Parameters<HttpResponseResolver<PathParams, MembersQueryRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getQueryLoyaltyMembersResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetLoyaltyMemberMockHandler = (overrideResponse?: MemberDetail | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<MemberDetail> | MemberDetail), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/loyalty/members/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetLoyaltyMemberResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteLoyaltyMemberMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/loyalty/members/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getGetLoyaltyGoogleObjectMockHandler = (overrideResponse?: GoogleObjectDump | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<GoogleObjectDump> | GoogleObjectDump), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/loyalty/members/:id/google-object', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetLoyaltyGoogleObjectResponseMock(),
      { status: 200
      })
  }, options)
}

export const getRefreshLoyaltyGooglePassMockHandler = (overrideResponse?: GoogleRefreshReport | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<GoogleRefreshReport> | GoogleRefreshReport), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }>('*/loyalty/members/:id/google-refresh', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getRefreshLoyaltyGooglePassResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetLoyaltyMemberWalletMockHandler = (overrideResponse?: MemberWallet | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<MemberWallet> | MemberWallet), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/loyalty/members/:id/wallet', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetLoyaltyMemberWalletResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetLoyaltyRewardItemsMockHandler = (overrideResponse?: RewardCatalogue | ((info: Parameters<HttpResponseResolver>[0]) => Promise<RewardCatalogue> | RewardCatalogue), options?: RequestHandlerOptions) => {
  return http.get('*/loyalty/reward-items', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetLoyaltyRewardItemsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutLoyaltyRewardItemsMockHandler = (overrideResponse?: RewardCatalogue | ((info: Parameters<HttpResponseResolver<PathParams, PutRewardItems>>[0]) => Promise<RewardCatalogue> | RewardCatalogue), options?: RequestHandlerOptions) => {
  return http.put<PathParams, PutRewardItems>('*/loyalty/reward-items', async (info: Parameters<HttpResponseResolver<PathParams, PutRewardItems>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutLoyaltyRewardItemsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetLoyaltySettingsMockHandler = (overrideResponse?: LoyaltySettings | ((info: Parameters<HttpResponseResolver>[0]) => Promise<LoyaltySettings> | LoyaltySettings), options?: RequestHandlerOptions) => {
  return http.get('*/loyalty/settings', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetLoyaltySettingsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutLoyaltySettingsMockHandler = (overrideResponse?: LoyaltySettings | ((info: Parameters<HttpResponseResolver<PathParams, LoyaltySettings>>[0]) => Promise<LoyaltySettings> | LoyaltySettings), options?: RequestHandlerOptions) => {
  return http.put<PathParams, LoyaltySettings>('*/loyalty/settings', async (info: Parameters<HttpResponseResolver<PathParams, LoyaltySettings>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutLoyaltySettingsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteLoyaltySettingsMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete('*/loyalty/settings', async (info: Parameters<HttpResponseResolver>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getGetLoyaltyStatsMockHandler = (overrideResponse?: RewardsStats | ((info: Parameters<HttpResponseResolver>[0]) => Promise<RewardsStats> | RewardsStats), options?: RequestHandlerOptions) => {
  return http.get('*/loyalty/stats', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetLoyaltyStatsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetLoyaltyTapSettingsMockHandler = (overrideResponse?: TapSettings | ((info: Parameters<HttpResponseResolver>[0]) => Promise<TapSettings> | TapSettings), options?: RequestHandlerOptions) => {
  return http.get('*/loyalty/taps/settings', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetLoyaltyTapSettingsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutLoyaltyTapSettingsMockHandler = (overrideResponse?: TapSettings | ((info: Parameters<HttpResponseResolver<PathParams, TapSettingsInput>>[0]) => Promise<TapSettings> | TapSettings), options?: RequestHandlerOptions) => {
  return http.put<PathParams, TapSettingsInput>('*/loyalty/taps/settings', async (info: Parameters<HttpResponseResolver<PathParams, TapSettingsInput>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutLoyaltyTapSettingsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateLoyaltyTapStandMockHandler = (overrideResponse?: TapSettings | ((info: Parameters<HttpResponseResolver<PathParams, TapStandInput>>[0]) => Promise<TapSettings> | TapSettings), options?: RequestHandlerOptions) => {
  return http.post<PathParams, TapStandInput>('*/loyalty/taps/stands', async (info: Parameters<HttpResponseResolver<PathParams, TapStandInput>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateLoyaltyTapStandResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteLoyaltyTapStandMockHandler = (overrideResponse?: TapSettings | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<TapSettings> | TapSettings), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/loyalty/taps/stands/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getDeleteLoyaltyTapStandResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUpdateLoyaltyTapStandMockHandler = (overrideResponse?: TapSettings | ((info: Parameters<HttpResponseResolver<{ id: string }, TapStandPatch>>[0]) => Promise<TapSettings> | TapSettings), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, TapStandPatch>('*/loyalty/taps/stands/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, TapStandPatch>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdateLoyaltyTapStandResponseMock(),
      { status: 200
      })
  }, options)
}

export const getRenewLoyaltyTapStandMockHandler = (overrideResponse?: TapSettings | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<TapSettings> | TapSettings), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }>('*/loyalty/taps/stands/:id/new-url', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getRenewLoyaltyTapStandResponseMock(),
      { status: 200
      })
  }, options)
}

export const getLoyaltyTapStandQrMockHandler = (overrideResponse?: QrResponse | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<QrResponse> | QrResponse), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/loyalty/taps/stands/:id/qr', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getLoyaltyTapStandQrResponseMock(),
      { status: 200
      })
  }, options)
}

export const getAcceptLoyaltyTapMockHandler = (overrideResponse?: TapAnswer | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<TapAnswer> | TapAnswer), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }>('*/loyalty/taps/:id/accept', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getAcceptLoyaltyTapResponseMock(),
      { status: 200
      })
  }, options)
}

export const getIgnoreLoyaltyTapMockHandler = (overrideResponse?: TapAnswer | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<TapAnswer> | TapAnswer), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }>('*/loyalty/taps/:id/ignore', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getIgnoreLoyaltyTapResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetLoyaltyTracksMockHandler = (overrideResponse?: TracksView | ((info: Parameters<HttpResponseResolver>[0]) => Promise<TracksView> | TracksView), options?: RequestHandlerOptions) => {
  return http.get('*/loyalty/tracks', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetLoyaltyTracksResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutLoyaltyTracksMockHandler = (overrideResponse?: TracksView | ((info: Parameters<HttpResponseResolver<PathParams, PutTracks>>[0]) => Promise<TracksView> | TracksView), options?: RequestHandlerOptions) => {
  return http.put<PathParams, PutTracks>('*/loyalty/tracks', async (info: Parameters<HttpResponseResolver<PathParams, PutTracks>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutLoyaltyTracksResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetLoyaltyWalletStatusMockHandler = (overrideResponse?: WalletStatus | ((info: Parameters<HttpResponseResolver>[0]) => Promise<WalletStatus> | WalletStatus), options?: RequestHandlerOptions) => {
  return http.get('*/loyalty/wallet-status', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetLoyaltyWalletStatusResponseMock(),
      { status: 200
      })
  }, options)
}

export const getMcpMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<PathParams, McpBody>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.post<PathParams, McpBody>('*/mcp', async (info: Parameters<HttpResponseResolver<PathParams, McpBody>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 202
      })
  }, options)
}

export const getPutSizeBaseMockHandler = (overrideResponse?: SizeBaseResult | ((info: Parameters<HttpResponseResolver<{ sizeId: string }, PutSizeBaseRequest>>[0]) => Promise<SizeBaseResult> | SizeBaseResult), options?: RequestHandlerOptions) => {
  return http.put<{ sizeId: string }, PutSizeBaseRequest>('*/menu-item-sizes/:sizeId/base', async (info: Parameters<HttpResponseResolver<{ sizeId: string }, PutSizeBaseRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutSizeBaseResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutSizeRecipeMockHandler = (overrideResponse?: RecipeCostResult | ((info: Parameters<HttpResponseResolver<{ sizeId: string }, PutRecipeRequest>>[0]) => Promise<RecipeCostResult> | RecipeCostResult), options?: RequestHandlerOptions) => {
  return http.put<{ sizeId: string }, PutRecipeRequest>('*/menu-item-sizes/:sizeId/recipe', async (info: Parameters<HttpResponseResolver<{ sizeId: string }, PutRecipeRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutSizeRecipeResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListMenuItemsMockHandler = (overrideResponse?: MenuItem[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<MenuItem[]> | MenuItem[]), options?: RequestHandlerOptions) => {
  return http.get('*/menu-items', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListMenuItemsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateMenuItemMockHandler = (overrideResponse?: MenuItemFull | ((info: Parameters<HttpResponseResolver<PathParams, CreateMenuItemRequest>>[0]) => Promise<MenuItemFull> | MenuItemFull), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateMenuItemRequest>('*/menu-items', async (info: Parameters<HttpResponseResolver<PathParams, CreateMenuItemRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateMenuItemResponseMock(),
      { status: 201
      })
  }, options)
}

export const getGetMenuItemMockHandler = (overrideResponse?: MenuItemFull | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<MenuItemFull> | MenuItemFull), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/menu-items/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetMenuItemResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteMenuItemMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/menu-items/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getUpdateMenuItemMockHandler = (overrideResponse?: MenuItem | ((info: Parameters<HttpResponseResolver<{ id: string }, UpdateMenuItemRequest>>[0]) => Promise<MenuItem> | MenuItem), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, UpdateMenuItemRequest>('*/menu-items/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, UpdateMenuItemRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdateMenuItemResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListAddonSlotsMockHandler = (overrideResponse?: AddonSlot[] | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<AddonSlot[]> | AddonSlot[]), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/menu-items/:id/addon-slots', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListAddonSlotsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateAddonSlotMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver<{ id: string }, CreateAddonSlotRequest>>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, CreateAddonSlotRequest>('*/menu-items/:id/addon-slots', async (info: Parameters<HttpResponseResolver<{ id: string }, CreateAddonSlotRequest>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getDeleteAddonSlotMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver<{ id: string; slotId: string }>>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string; slotId: string }>('*/menu-items/:id/addon-slots/:slotId', async (info: Parameters<HttpResponseResolver<{ id: string; slotId: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getUpdateAddonSlotMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver<{ id: string; slotId: string }, UpdateAddonSlotRequest>>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string; slotId: string }, UpdateAddonSlotRequest>('*/menu-items/:id/addon-slots/:slotId', async (info: Parameters<HttpResponseResolver<{ id: string; slotId: string }, UpdateAddonSlotRequest>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getPutAllowedAddonsMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver<{ id: string }, PutAllowedAddonsRequest>>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.put<{ id: string }, PutAllowedAddonsRequest>('*/menu-items/:id/allowed-addons', async (info: Parameters<HttpResponseResolver<{ id: string }, PutAllowedAddonsRequest>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getGetItemCostMockHandler = (overrideResponse?: SizeCostOut[] | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<SizeCostOut[]> | SizeCostOut[]), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/menu-items/:id/cost', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetItemCostResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetMenuItemDosesMockHandler = (overrideResponse?: ItemDose[] | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<ItemDose[]> | ItemDose[]), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/menu-items/:id/doses', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetMenuItemDosesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutMenuItemDoseMockHandler = (overrideResponse?: ItemDose[] | ((info: Parameters<HttpResponseResolver<{ id: string; gid: string }, ItemDoseInput>>[0]) => Promise<ItemDose[]> | ItemDose[]), options?: RequestHandlerOptions) => {
  return http.put<{ id: string; gid: string }, ItemDoseInput>('*/menu-items/:id/doses/:gid', async (info: Parameters<HttpResponseResolver<{ id: string; gid: string }, ItemDoseInput>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutMenuItemDoseResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutMenuItemDoseStopsMockHandler = (overrideResponse?: ItemDose[] | ((info: Parameters<HttpResponseResolver<{ id: string; gid: string }, DoseStopsInput>>[0]) => Promise<ItemDose[]> | ItemDose[]), options?: RequestHandlerOptions) => {
  return http.put<{ id: string; gid: string }, DoseStopsInput>('*/menu-items/:id/doses/:gid/stops', async (info: Parameters<HttpResponseResolver<{ id: string; gid: string }, DoseStopsInput>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutMenuItemDoseStopsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteMenuItemDoseStopsMockHandler = (overrideResponse?: ItemDose[] | ((info: Parameters<HttpResponseResolver<{ id: string; gid: string }>>[0]) => Promise<ItemDose[]> | ItemDose[]), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string; gid: string }>('*/menu-items/:id/doses/:gid/stops', async (info: Parameters<HttpResponseResolver<{ id: string; gid: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getDeleteMenuItemDoseStopsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDuplicateItemMockHandler = (overrideResponse?: StudioAggregate | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<StudioAggregate> | StudioAggregate), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }>('*/menu-items/:id/duplicate', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getDuplicateItemResponseMock(),
      { status: 201
      })
  }, options)
}

export const getPutMealMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }, MealLinkWrite>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.put<{ id: string }, MealLinkWrite>('*/menu-items/:id/meal', async (info: Parameters<HttpResponseResolver<{ id: string }, MealLinkWrite>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getPutModifierGroupsMockHandler = (overrideResponse?: StudioAggregate | ((info: Parameters<HttpResponseResolver<{ id: string }, PutModifierGroupsRequest>>[0]) => Promise<StudioAggregate> | StudioAggregate), options?: RequestHandlerOptions) => {
  return http.put<{ id: string }, PutModifierGroupsRequest>('*/menu-items/:id/modifier-groups', async (info: Parameters<HttpResponseResolver<{ id: string }, PutModifierGroupsRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutModifierGroupsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListOptionalFieldsMockHandler = (overrideResponse?: OptionalField[] | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<OptionalField[]> | OptionalField[]), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/menu-items/:id/optionals', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListOptionalFieldsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateOptionalFieldMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver<{ id: string }, CreateOptionalFieldRequest>>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, CreateOptionalFieldRequest>('*/menu-items/:id/optionals', async (info: Parameters<HttpResponseResolver<{ id: string }, CreateOptionalFieldRequest>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getDeleteOptionalFieldMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver<{ id: string; fieldId: string }>>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string; fieldId: string }>('*/menu-items/:id/optionals/:fieldId', async (info: Parameters<HttpResponseResolver<{ id: string; fieldId: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getUpdateOptionalFieldMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver<{ id: string; fieldId: string }, UpdateOptionalFieldRequest>>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string; fieldId: string }, UpdateOptionalFieldRequest>('*/menu-items/:id/optionals/:fieldId', async (info: Parameters<HttpResponseResolver<{ id: string; fieldId: string }, UpdateOptionalFieldRequest>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getPutItemOptionsMockHandler = (overrideResponse?: ItemOptionOut[] | ((info: Parameters<HttpResponseResolver<{ id: string }, PutItemOptionsRequest>>[0]) => Promise<ItemOptionOut[]> | ItemOptionOut[]), options?: RequestHandlerOptions) => {
  return http.put<{ id: string }, PutItemOptionsRequest>('*/menu-items/:id/options', async (info: Parameters<HttpResponseResolver<{ id: string }, PutItemOptionsRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutItemOptionsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListAddonOverridesMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/menu-items/:id/overrides', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getUpsertAddonOverrideMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver<{ id: string }, UpsertAddonOverrideRequest>>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, UpsertAddonOverrideRequest>('*/menu-items/:id/overrides', async (info: Parameters<HttpResponseResolver<{ id: string }, UpsertAddonOverrideRequest>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getDeleteAddonOverrideMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver<{ id: string; overrideId: string }>>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string; overrideId: string }>('*/menu-items/:id/overrides/:overrideId', async (info: Parameters<HttpResponseResolver<{ id: string; overrideId: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getPreviewMenuItemMockHandler = (overrideResponse?: PreviewResponse | ((info: Parameters<HttpResponseResolver<{ id: string }, PreviewRequest>>[0]) => Promise<PreviewResponse> | PreviewResponse), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, PreviewRequest>('*/menu-items/:id/preview', async (info: Parameters<HttpResponseResolver<{ id: string }, PreviewRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPreviewMenuItemResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetRecipeLinkMockHandler = (overrideResponse?: RecipeLinkInfo | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<RecipeLinkInfo> | RecipeLinkInfo), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/menu-items/:id/recipe-link', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetRecipeLinkResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteRecipeLinkMockHandler = (overrideResponse?: RecipeLinkInfo | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<RecipeLinkInfo> | RecipeLinkInfo), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/menu-items/:id/recipe-link', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getDeleteRecipeLinkResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutSizesMockHandler = (overrideResponse?: StudioAggregate | ((info: Parameters<HttpResponseResolver<{ id: string }, PutSizesRequest>>[0]) => Promise<StudioAggregate> | StudioAggregate), options?: RequestHandlerOptions) => {
  return http.put<{ id: string }, PutSizesRequest>('*/menu-items/:id/sizes', async (info: Parameters<HttpResponseResolver<{ id: string }, PutSizesRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutSizesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUpsertSizeMockHandler = (overrideResponse?: ItemSize | ((info: Parameters<HttpResponseResolver<{ id: string }, UpsertSizeRequest>>[0]) => Promise<ItemSize> | ItemSize), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, UpsertSizeRequest>('*/menu-items/:id/sizes', async (info: Parameters<HttpResponseResolver<{ id: string }, UpsertSizeRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpsertSizeResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteSizeMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string; sid: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string; sid: string }>('*/menu-items/:id/sizes/:sid', async (info: Parameters<HttpResponseResolver<{ id: string; sid: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getGetStudioMockHandler = (overrideResponse?: StudioAggregate | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<StudioAggregate> | StudioAggregate), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/menu-items/:id/studio', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetStudioResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutPriceOverrideMockHandler = (overrideResponse?: PriceOverrideOut | ((info: Parameters<HttpResponseResolver<PathParams, PriceOverrideRequest>>[0]) => Promise<PriceOverrideOut> | PriceOverrideOut), options?: RequestHandlerOptions) => {
  return http.put<PathParams, PriceOverrideRequest>('*/menu-price-overrides', async (info: Parameters<HttpResponseResolver<PathParams, PriceOverrideRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutPriceOverrideResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeletePriceOverrideMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<PathParams, PriceOverrideRequest>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<PathParams, PriceOverrideRequest>('*/menu-price-overrides', async (info: Parameters<HttpResponseResolver<PathParams, PriceOverrideRequest>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getBulkMenuMockHandler = (overrideResponse?: BulkMenuResponse | ((info: Parameters<HttpResponseResolver<PathParams, BulkMenuRequest>>[0]) => Promise<BulkMenuResponse> | BulkMenuResponse), options?: RequestHandlerOptions) => {
  return http.post<PathParams, BulkMenuRequest>('*/menu/bulk', async (info: Parameters<HttpResponseResolver<PathParams, BulkMenuRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBulkMenuResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetMenuLintMockHandler = (overrideResponse?: LintIssue[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<LintIssue[]> | LintIssue[]), options?: RequestHandlerOptions) => {
  return http.get('*/menu/lint', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetMenuLintResponseMock(),
      { status: 200
      })
  }, options)
}

export const getRunMetricsQueryMockHandler = (overrideResponse?: MetricsQueryResponse | ((info: Parameters<HttpResponseResolver<PathParams, MetricsQueryRequest>>[0]) => Promise<MetricsQueryResponse> | MetricsQueryResponse), options?: RequestHandlerOptions) => {
  return http.post<PathParams, MetricsQueryRequest>('*/metrics/query', async (info: Parameters<HttpResponseResolver<PathParams, MetricsQueryRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getRunMetricsQueryResponseMock(),
      { status: 200
      })
  }, options)
}

export const getSchemaMockHandler = (overrideResponse?: RegistryInfo | ((info: Parameters<HttpResponseResolver>[0]) => Promise<RegistryInfo> | RegistryInfo), options?: RequestHandlerOptions) => {
  return http.get('*/metrics/schema', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getSchemaResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListGroupsMockHandler = (overrideResponse?: GroupOut[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<GroupOut[]> | GroupOut[]), options?: RequestHandlerOptions) => {
  return http.get('*/modifier-groups', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListGroupsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateGroupMockHandler = (overrideResponse?: GroupOut | ((info: Parameters<HttpResponseResolver<PathParams, CreateGroupRequest>>[0]) => Promise<GroupOut> | GroupOut), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateGroupRequest>('*/modifier-groups', async (info: Parameters<HttpResponseResolver<PathParams, CreateGroupRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateGroupResponseMock(),
      { status: 201
      })
  }, options)
}

export const getDeleteGroupMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ gid: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ gid: string }>('*/modifier-groups/:gid', async (info: Parameters<HttpResponseResolver<{ gid: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getPatchGroupMockHandler = (overrideResponse?: GroupOut | ((info: Parameters<HttpResponseResolver<{ gid: string }, PatchGroupRequest>>[0]) => Promise<GroupOut> | GroupOut), options?: RequestHandlerOptions) => {
  return http.patch<{ gid: string }, PatchGroupRequest>('*/modifier-groups/:gid', async (info: Parameters<HttpResponseResolver<{ gid: string }, PatchGroupRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPatchGroupResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutModifierGroupAmountMockHandler = (overrideResponse?: GroupAmount | ((info: Parameters<HttpResponseResolver<{ gid: string }, GroupAmount>>[0]) => Promise<GroupAmount> | GroupAmount), options?: RequestHandlerOptions) => {
  return http.put<{ gid: string }, GroupAmount>('*/modifier-groups/:gid/amount', async (info: Parameters<HttpResponseResolver<{ gid: string }, GroupAmount>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutModifierGroupAmountResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteModifierGroupAmountMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ gid: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ gid: string }>('*/modifier-groups/:gid/amount', async (info: Parameters<HttpResponseResolver<{ gid: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getCreateOptionMockHandler = (overrideResponse?: GroupOptionOut | ((info: Parameters<HttpResponseResolver<{ gid: string }, CreateOptionRequest>>[0]) => Promise<GroupOptionOut> | GroupOptionOut), options?: RequestHandlerOptions) => {
  return http.post<{ gid: string }, CreateOptionRequest>('*/modifier-groups/:gid/options', async (info: Parameters<HttpResponseResolver<{ gid: string }, CreateOptionRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateOptionResponseMock(),
      { status: 201
      })
  }, options)
}

export const getGetGroupUsageMockHandler = (overrideResponse?: GroupUsageItem[] | ((info: Parameters<HttpResponseResolver<{ gid: string }>>[0]) => Promise<GroupUsageItem[]> | GroupUsageItem[]), options?: RequestHandlerOptions) => {
  return http.get<{ gid: string }>('*/modifier-groups/:gid/usage', async (info: Parameters<HttpResponseResolver<{ gid: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetGroupUsageResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteOptionMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ oid: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ oid: string }>('*/modifier-options/:oid', async (info: Parameters<HttpResponseResolver<{ oid: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getPatchOptionMockHandler = (overrideResponse?: GroupOptionOut | ((info: Parameters<HttpResponseResolver<{ oid: string }, PatchOptionRequest>>[0]) => Promise<GroupOptionOut> | GroupOptionOut), options?: RequestHandlerOptions) => {
  return http.patch<{ oid: string }, PatchOptionRequest>('*/modifier-options/:oid', async (info: Parameters<HttpResponseResolver<{ oid: string }, PatchOptionRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPatchOptionResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutOptionRecipeMockHandler = (overrideResponse?: OptionRecipeLineInput[] | ((info: Parameters<HttpResponseResolver<{ oid: string }, OptionRecipeLineInput[]>>[0]) => Promise<OptionRecipeLineInput[]> | OptionRecipeLineInput[]), options?: RequestHandlerOptions) => {
  return http.put<{ oid: string }, OptionRecipeLineInput[]>('*/modifier-options/:oid/recipe', async (info: Parameters<HttpResponseResolver<{ oid: string }, OptionRecipeLineInput[]>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutOptionRecipeResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListOpenTicketsMockHandler = (overrideResponse?: OpenTicketView[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<OpenTicketView[]> | OpenTicketView[]), options?: RequestHandlerOptions) => {
  return http.get('*/open-tickets', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListOpenTicketsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateOpenTicketMockHandler = (overrideResponse?: OpenTicketView | ((info: Parameters<HttpResponseResolver<PathParams, CreateOpenTicketRequest>>[0]) => Promise<OpenTicketView> | OpenTicketView), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateOpenTicketRequest>('*/open-tickets', async (info: Parameters<HttpResponseResolver<PathParams, CreateOpenTicketRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateOpenTicketResponseMock(),
      { status: 201
      })
  }, options)
}

export const getGetOpenTicketMockHandler = (overrideResponse?: OpenTicketView | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<OpenTicketView> | OpenTicketView), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/open-tickets/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetOpenTicketResponseMock(),
      { status: 200
      })
  }, options)
}

export const getSetTicketCustomerMockHandler = (overrideResponse?: SetTicketCustomerResponse | ((info: Parameters<HttpResponseResolver<{ id: string }, SetTicketCustomerRequest>>[0]) => Promise<SetTicketCustomerResponse> | SetTicketCustomerResponse), options?: RequestHandlerOptions) => {
  return http.put<{ id: string }, SetTicketCustomerRequest>('*/open-tickets/:id/customer', async (info: Parameters<HttpResponseResolver<{ id: string }, SetTicketCustomerRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getSetTicketCustomerResponseMock(),
      { status: 200
      })
  }, options)
}

export const getVoidTicketLineMockHandler = (overrideResponse?: OpenTicketView | ((info: Parameters<HttpResponseResolver<{ id: string; itemId: string }, VoidOpenTicketRequest>>[0]) => Promise<OpenTicketView> | OpenTicketView), options?: RequestHandlerOptions) => {
  return http.post<{ id: string; itemId: string }, VoidOpenTicketRequest>('*/open-tickets/:id/items/:itemId/void', async (info: Parameters<HttpResponseResolver<{ id: string; itemId: string }, VoidOpenTicketRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getVoidTicketLineResponseMock(),
      { status: 200
      })
  }, options)
}

export const getAddRoundMockHandler = (overrideResponse?: OpenTicketView | ((info: Parameters<HttpResponseResolver<{ id: string }, AddRoundRequest>>[0]) => Promise<OpenTicketView> | OpenTicketView), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, AddRoundRequest>('*/open-tickets/:id/rounds', async (info: Parameters<HttpResponseResolver<{ id: string }, AddRoundRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getAddRoundResponseMock(),
      { status: 200
      })
  }, options)
}

export const getSettleOpenTicketMockHandler = (overrideResponse?: Order | ((info: Parameters<HttpResponseResolver<{ id: string }, SettleOpenTicketRequest>>[0]) => Promise<Order> | Order), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, SettleOpenTicketRequest>('*/open-tickets/:id/settle', async (info: Parameters<HttpResponseResolver<{ id: string }, SettleOpenTicketRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getSettleOpenTicketResponseMock(),
      { status: 200
      })
  }, options)
}

export const getMoveTicketTableMockHandler = (overrideResponse?: OpenTicketView | ((info: Parameters<HttpResponseResolver<{ id: string }, MoveTicketTableRequest>>[0]) => Promise<OpenTicketView> | OpenTicketView), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, MoveTicketTableRequest>('*/open-tickets/:id/table', async (info: Parameters<HttpResponseResolver<{ id: string }, MoveTicketTableRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getMoveTicketTableResponseMock(),
      { status: 200
      })
  }, options)
}

export const getVoidOpenTicketMockHandler = (overrideResponse?: OpenTicketView | ((info: Parameters<HttpResponseResolver<{ id: string }, VoidOpenTicketRequest>>[0]) => Promise<OpenTicketView> | OpenTicketView), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, VoidOpenTicketRequest>('*/open-tickets/:id/void', async (info: Parameters<HttpResponseResolver<{ id: string }, VoidOpenTicketRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getVoidOpenTicketResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPublicOpenapiMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.get('*/openapi.json', async (info: Parameters<HttpResponseResolver>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getOrderFlowTapMockHandler = (overrideResponse?: FlowTapResponse | ((info: Parameters<HttpResponseResolver<PathParams, FlowTapBody>>[0]) => Promise<FlowTapResponse> | FlowTapResponse), options?: RequestHandlerOptions) => {
  return http.post<PathParams, FlowTapBody>('*/order-flow/events', async (info: Parameters<HttpResponseResolver<PathParams, FlowTapBody>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getOrderFlowTapResponseMock(),
      { status: 200
      })
  }, options)
}

export const getOrderFlowLiveMockHandler = (overrideResponse?: FlowLive | ((info: Parameters<HttpResponseResolver>[0]) => Promise<FlowLive> | FlowLive), options?: RequestHandlerOptions) => {
  return http.get('*/order-flow/live', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getOrderFlowLiveResponseMock(),
      { status: 200
      })
  }, options)
}

export const getOrderFlowOrderStepsMockHandler = (overrideResponse?: FlowOrderSteps | ((info: Parameters<HttpResponseResolver<{ orderId: string }>>[0]) => Promise<FlowOrderSteps> | FlowOrderSteps), options?: RequestHandlerOptions) => {
  return http.get<{ orderId: string }>('*/order-flow/orders/:orderId', async (info: Parameters<HttpResponseResolver<{ orderId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getOrderFlowOrderStepsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListOrdersMockHandler = (overrideResponse?: PaginatedOrders | ((info: Parameters<HttpResponseResolver>[0]) => Promise<PaginatedOrders> | PaginatedOrders), options?: RequestHandlerOptions) => {
  return http.get('*/orders', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListOrdersResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateOrderMockHandler = (overrideResponse?: OrderFull | ((info: Parameters<HttpResponseResolver<PathParams, CreateOrderRequest>>[0]) => Promise<OrderFull> | OrderFull), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateOrderRequest>('*/orders', async (info: Parameters<HttpResponseResolver<PathParams, CreateOrderRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateOrderResponseMock(),
      { status: 201
      })
  }, options)
}

export const getExportOrdersMockHandler = (overrideResponse?: ExportResponse | ((info: Parameters<HttpResponseResolver>[0]) => Promise<ExportResponse> | ExportResponse), options?: RequestHandlerOptions) => {
  return http.get('*/orders/export', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getExportOrdersResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPreviewRecipeMockHandler = (overrideResponse?: PreviewIngredient[] | ((info: Parameters<HttpResponseResolver<PathParams, PreviewRecipeRequest>>[0]) => Promise<PreviewIngredient[]> | PreviewIngredient[]), options?: RequestHandlerOptions) => {
  return http.post<PathParams, PreviewRecipeRequest>('*/orders/preview-recipe', async (info: Parameters<HttpResponseResolver<PathParams, PreviewRecipeRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPreviewRecipeResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetOrderMockHandler = (overrideResponse?: OrderFull | ((info: Parameters<HttpResponseResolver<{ orderId: string }>>[0]) => Promise<OrderFull> | OrderFull), options?: RequestHandlerOptions) => {
  return http.get<{ orderId: string }>('*/orders/:orderId', async (info: Parameters<HttpResponseResolver<{ orderId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetOrderResponseMock(),
      { status: 200
      })
  }, options)
}

export const getVoidOrderMockHandler = (overrideResponse?: Order | ((info: Parameters<HttpResponseResolver<{ orderId: string }, VoidOrderRequest>>[0]) => Promise<Order> | Order), options?: RequestHandlerOptions) => {
  return http.post<{ orderId: string }, VoidOrderRequest>('*/orders/:orderId/void', async (info: Parameters<HttpResponseResolver<{ orderId: string }, VoidOrderRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getVoidOrderResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListOrgsMockHandler = (overrideResponse?: Org[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<Org[]> | Org[]), options?: RequestHandlerOptions) => {
  return http.get('*/orgs', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListOrgsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateOrgMockHandler = (overrideResponse?: Org | ((info: Parameters<HttpResponseResolver<PathParams, CreateOrgMultipart>>[0]) => Promise<Org> | Org), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateOrgMultipart>('*/orgs', async (info: Parameters<HttpResponseResolver<PathParams, CreateOrgMultipart>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateOrgResponseMock(),
      { status: 201
      })
  }, options)
}

export const getProvisionOrgMockHandler = (overrideResponse?: ProvisionedOrg | ((info: Parameters<HttpResponseResolver<PathParams, ProvisionOrgRequest>>[0]) => Promise<ProvisionedOrg> | ProvisionedOrg), options?: RequestHandlerOptions) => {
  return http.post<PathParams, ProvisionOrgRequest>('*/orgs/provision', async (info: Parameters<HttpResponseResolver<PathParams, ProvisionOrgRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getProvisionOrgResponseMock(),
      { status: 201
      })
  }, options)
}

export const getListTemplatesMockHandler = (overrideResponse?: OrgTemplate[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<OrgTemplate[]> | OrgTemplate[]), options?: RequestHandlerOptions) => {
  return http.get('*/orgs/templates', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListTemplatesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetOrgMockHandler = (overrideResponse?: Org | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<Org> | Org), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/orgs/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetOrgResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteOrgMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/orgs/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getUpdateOrgMockHandler = (overrideResponse?: Org | ((info: Parameters<HttpResponseResolver<{ id: string }, UpdateOrgRequest>>[0]) => Promise<Org> | Org), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, UpdateOrgRequest>('*/orgs/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, UpdateOrgRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdateOrgResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutOrgAddonMockHandler = (overrideResponse?: PlanState | ((info: Parameters<HttpResponseResolver<{ id: string; feature: string }, AddonRequest>>[0]) => Promise<PlanState> | PlanState), options?: RequestHandlerOptions) => {
  return http.put<{ id: string; feature: string }, AddonRequest>('*/orgs/:id/addons/:feature', async (info: Parameters<HttpResponseResolver<{ id: string; feature: string }, AddonRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutOrgAddonResponseMock(),
      { status: 200
      })
  }, options)
}

export const getEndOrgAddonMockHandler = (overrideResponse?: PlanState | ((info: Parameters<HttpResponseResolver<{ id: string; feature: string }>>[0]) => Promise<PlanState> | PlanState), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string; feature: string }>('*/orgs/:id/addons/:feature', async (info: Parameters<HttpResponseResolver<{ id: string; feature: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getEndOrgAddonResponseMock(),
      { status: 200
      })
  }, options)
}

export const getOrgBookingQrMockHandler = (overrideResponse?: QrResponse | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<QrResponse> | QrResponse), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/orgs/:id/booking-qr', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getOrgBookingQrResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUploadOrgCardImageMockHandler = (overrideResponse?: Org | ((info: Parameters<HttpResponseResolver<{ id: string }, UploadCardImageMultipart>>[0]) => Promise<Org> | Org), options?: RequestHandlerOptions) => {
  return http.put<{ id: string }, UploadCardImageMultipart>('*/orgs/:id/card-image', async (info: Parameters<HttpResponseResolver<{ id: string }, UploadCardImageMultipart>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUploadOrgCardImageResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetLinksPageMockHandler = (overrideResponse?: LinksPageSettings | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<LinksPageSettings> | LinksPageSettings), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/orgs/:id/links-page', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetLinksPageResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutLinksPageMockHandler = (overrideResponse?: LinksPageSettings | ((info: Parameters<HttpResponseResolver<{ id: string }, LinksPageInput>>[0]) => Promise<LinksPageSettings> | LinksPageSettings), options?: RequestHandlerOptions) => {
  return http.put<{ id: string }, LinksPageInput>('*/orgs/:id/links-page', async (info: Parameters<HttpResponseResolver<{ id: string }, LinksPageInput>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutLinksPageResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetMenuDisplayMockHandler = (overrideResponse?: MenuDisplaySettings | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<MenuDisplaySettings> | MenuDisplaySettings), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/orgs/:id/links-page/menu-display', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetMenuDisplayResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutMenuDisplayMockHandler = (overrideResponse?: MenuDisplaySettings | ((info: Parameters<HttpResponseResolver<{ id: string }, MenuDisplayInput>>[0]) => Promise<MenuDisplaySettings> | MenuDisplaySettings), options?: RequestHandlerOptions) => {
  return http.put<{ id: string }, MenuDisplayInput>('*/orgs/:id/links-page/menu-display', async (info: Parameters<HttpResponseResolver<{ id: string }, MenuDisplayInput>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutMenuDisplayResponseMock(),
      { status: 200
      })
  }, options)
}

export const getOrgLinksQrMockHandler = (overrideResponse?: QrResponse | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<QrResponse> | QrResponse), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/orgs/:id/links-qr', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getOrgLinksQrResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUploadOrgLogoMockHandler = (overrideResponse?: Org | ((info: Parameters<HttpResponseResolver<{ id: string }, UploadLogoMultipart>>[0]) => Promise<Org> | Org), options?: RequestHandlerOptions) => {
  return http.put<{ id: string }, UploadLogoMultipart>('*/orgs/:id/logo', async (info: Parameters<HttpResponseResolver<{ id: string }, UploadLogoMultipart>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUploadOrgLogoResponseMock(),
      { status: 200
      })
  }, options)
}

export const getOrgLoyaltyQrMockHandler = (overrideResponse?: QrResponse | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<QrResponse> | QrResponse), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/orgs/:id/loyalty-qr', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getOrgLoyaltyQrResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetOrgModulesMockHandler = (overrideResponse?: OrgModules | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<OrgModules> | OrgModules), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/orgs/:id/modules', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetOrgModulesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getOfflineAuthBundleMockHandler = (overrideResponse?: OfflineAuthBundle | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<OfflineAuthBundle> | OfflineAuthBundle), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/orgs/:id/offline-auth-bundle', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getOfflineAuthBundleResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetOnboardingMockHandler = (overrideResponse?: OnboardingStatus | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<OnboardingStatus> | OnboardingStatus), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/orgs/:id/onboarding', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetOnboardingResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCompleteOnboardingMockHandler = (overrideResponse?: OnboardingStatus | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<OnboardingStatus> | OnboardingStatus), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }>('*/orgs/:id/onboarding/complete', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCompleteOnboardingResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetOrgPlanMockHandler = (overrideResponse?: PlanState | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<PlanState> | PlanState), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/orgs/:id/plan', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetOrgPlanResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutActiveTillMockHandler = (overrideResponse?: PlanState | ((info: Parameters<HttpResponseResolver<{ id: string }, ActiveTillRequest>>[0]) => Promise<PlanState> | PlanState), options?: RequestHandlerOptions) => {
  return http.put<{ id: string }, ActiveTillRequest>('*/orgs/:id/plan/active-till', async (info: Parameters<HttpResponseResolver<{ id: string }, ActiveTillRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutActiveTillResponseMock(),
      { status: 200
      })
  }, options)
}

export const getOrgQrMockHandler = (overrideResponse?: QrResponse | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<QrResponse> | QrResponse), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/orgs/:id/qr', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getOrgQrResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetReadinessMockHandler = (overrideResponse?: Readiness | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<Readiness> | Readiness), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/orgs/:id/readiness', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetReadinessResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListRulesMockHandler = (overrideResponse?: PackagingRuleOut[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<PackagingRuleOut[]> | PackagingRuleOut[]), options?: RequestHandlerOptions) => {
  return http.get('*/packaging-rules', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListRulesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateRuleMockHandler = (overrideResponse?: PackagingRuleOut | ((info: Parameters<HttpResponseResolver<PathParams, CreatePackagingRuleRequest>>[0]) => Promise<PackagingRuleOut> | PackagingRuleOut), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreatePackagingRuleRequest>('*/packaging-rules', async (info: Parameters<HttpResponseResolver<PathParams, CreatePackagingRuleRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateRuleResponseMock(),
      { status: 201
      })
  }, options)
}

export const getApplyRulesMockHandler = (overrideResponse?: ApplyPackagingRulesResult | ((info: Parameters<HttpResponseResolver>[0]) => Promise<ApplyPackagingRulesResult> | ApplyPackagingRulesResult), options?: RequestHandlerOptions) => {
  return http.post('*/packaging-rules/apply', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getApplyRulesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteRuleMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/packaging-rules/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getPatchRuleMockHandler = (overrideResponse?: PackagingRuleOut | ((info: Parameters<HttpResponseResolver<{ id: string }, PatchPackagingRuleRequest>>[0]) => Promise<PackagingRuleOut> | PackagingRuleOut), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, PatchPackagingRuleRequest>('*/packaging-rules/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, PatchPackagingRuleRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPatchRuleResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListPaymentMethodsMockHandler = (overrideResponse?: OrgPaymentMethod[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<OrgPaymentMethod[]> | OrgPaymentMethod[]), options?: RequestHandlerOptions) => {
  return http.get('*/payment-methods', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListPaymentMethodsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreatePaymentMethodMockHandler = (overrideResponse?: OrgPaymentMethod | ((info: Parameters<HttpResponseResolver<PathParams, CreatePaymentMethodRequest>>[0]) => Promise<OrgPaymentMethod> | OrgPaymentMethod), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreatePaymentMethodRequest>('*/payment-methods', async (info: Parameters<HttpResponseResolver<PathParams, CreatePaymentMethodRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreatePaymentMethodResponseMock(),
      { status: 201
      })
  }, options)
}

export const getGetAvailabilityMockHandler = (overrideResponse?: PaymentMethodAvailability | ((info: Parameters<HttpResponseResolver>[0]) => Promise<PaymentMethodAvailability> | PaymentMethodAvailability), options?: RequestHandlerOptions) => {
  return http.get('*/payment-methods/availability', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetAvailabilityResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutBranchAvailabilityMockHandler = (overrideResponse?: AllowList | ((info: Parameters<HttpResponseResolver<{ branchId: string }, AllowList>>[0]) => Promise<AllowList> | AllowList), options?: RequestHandlerOptions) => {
  return http.put<{ branchId: string }, AllowList>('*/payment-methods/availability/branches/:branchId', async (info: Parameters<HttpResponseResolver<{ branchId: string }, AllowList>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutBranchAvailabilityResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutDeviceAvailabilityMockHandler = (overrideResponse?: AllowList | ((info: Parameters<HttpResponseResolver<{ deviceId: string }, AllowList>>[0]) => Promise<AllowList> | AllowList), options?: RequestHandlerOptions) => {
  return http.put<{ deviceId: string }, AllowList>('*/payment-methods/availability/devices/:deviceId', async (info: Parameters<HttpResponseResolver<{ deviceId: string }, AllowList>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutDeviceAvailabilityResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutUserAvailabilityMockHandler = (overrideResponse?: AllowList | ((info: Parameters<HttpResponseResolver<{ userId: string }, AllowList>>[0]) => Promise<AllowList> | AllowList), options?: RequestHandlerOptions) => {
  return http.put<{ userId: string }, AllowList>('*/payment-methods/availability/users/:userId', async (info: Parameters<HttpResponseResolver<{ userId: string }, AllowList>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutUserAvailabilityResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetEffectiveMockHandler = (overrideResponse?: OrgPaymentMethod[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<OrgPaymentMethod[]> | OrgPaymentMethod[]), options?: RequestHandlerOptions) => {
  return http.get('*/payment-methods/effective', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetEffectiveResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUpdatePaymentMethodMockHandler = (overrideResponse?: OrgPaymentMethod | ((info: Parameters<HttpResponseResolver<{ id: string }, UpdatePaymentMethodRequest>>[0]) => Promise<OrgPaymentMethod> | OrgPaymentMethod), options?: RequestHandlerOptions) => {
  return http.put<{ id: string }, UpdatePaymentMethodRequest>('*/payment-methods/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, UpdatePaymentMethodRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdatePaymentMethodResponseMock(),
      { status: 200
      })
  }, options)
}

export const getActivatePaymentMethodMockHandler = (overrideResponse?: OrgPaymentMethod | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<OrgPaymentMethod> | OrgPaymentMethod), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }>('*/payment-methods/:id/activate', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getActivatePaymentMethodResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeactivatePaymentMethodMockHandler = (overrideResponse?: OrgPaymentMethod | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<OrgPaymentMethod> | OrgPaymentMethod), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }>('*/payment-methods/:id/deactivate', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getDeactivatePaymentMethodResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetPermissionMatrixMockHandler = (overrideResponse?: PermissionMatrix[] | ((info: Parameters<HttpResponseResolver<{ userId: string }>>[0]) => Promise<PermissionMatrix[]> | PermissionMatrix[]), options?: RequestHandlerOptions) => {
  return http.get<{ userId: string }>('*/permissions/matrix/:userId', async (info: Parameters<HttpResponseResolver<{ userId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetPermissionMatrixResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetRolePermissionsMockHandler = (overrideResponse?: RolePermission[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<RolePermission[]> | RolePermission[]), options?: RequestHandlerOptions) => {
  return http.get('*/permissions/roles', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetRolePermissionsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUpsertRolePermissionMockHandler = (overrideResponse?: RolePermission | ((info: Parameters<HttpResponseResolver<PathParams, UpsertRolePermissionRequest>>[0]) => Promise<RolePermission> | RolePermission), options?: RequestHandlerOptions) => {
  return http.put<PathParams, UpsertRolePermissionRequest>('*/permissions/roles', async (info: Parameters<HttpResponseResolver<PathParams, UpsertRolePermissionRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpsertRolePermissionResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetUserPermissionsMockHandler = (overrideResponse?: Permission[] | ((info: Parameters<HttpResponseResolver<{ userId: string }>>[0]) => Promise<Permission[]> | Permission[]), options?: RequestHandlerOptions) => {
  return http.get<{ userId: string }>('*/permissions/user/:userId', async (info: Parameters<HttpResponseResolver<{ userId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetUserPermissionsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUpsertUserPermissionMockHandler = (overrideResponse?: Permission | ((info: Parameters<HttpResponseResolver<{ userId: string }, UpsertPermissionRequest>>[0]) => Promise<Permission> | Permission), options?: RequestHandlerOptions) => {
  return http.put<{ userId: string }, UpsertPermissionRequest>('*/permissions/user/:userId', async (info: Parameters<HttpResponseResolver<{ userId: string }, UpsertPermissionRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpsertUserPermissionResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteUserPermissionMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ userId: string; resource: string; action: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ userId: string; resource: string; action: string }>('*/permissions/user/:userId/:resource/:action', async (info: Parameters<HttpResponseResolver<{ userId: string; resource: string; action: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getGetProductionBomMockHandler = (overrideResponse?: ProductionBom | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<ProductionBom> | ProductionBom), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/production/boms/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetProductionBomResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUpdateProductionBomMockHandler = (overrideResponse?: ProductionBom | ((info: Parameters<HttpResponseResolver<{ id: string }, UpdateBomRequest>>[0]) => Promise<ProductionBom> | ProductionBom), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, UpdateBomRequest>('*/production/boms/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, UpdateBomRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdateProductionBomResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateProductionBomVersionMockHandler = (overrideResponse?: ProductionBom | ((info: Parameters<HttpResponseResolver<{ id: string }, CreateBomVersionRequest>>[0]) => Promise<ProductionBom> | ProductionBom), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, CreateBomVersionRequest>('*/production/boms/:id/versions', async (info: Parameters<HttpResponseResolver<{ id: string }, CreateBomVersionRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateProductionBomVersionResponseMock(),
      { status: 201
      })
  }, options)
}

export const getListProductionOrdersMockHandler = (overrideResponse?: ProductionOrder[] | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<ProductionOrder[]> | ProductionOrder[]), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/production/branches/:branchId/orders', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListProductionOrdersResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateProductionOrderMockHandler = (overrideResponse?: ProductionOrder | ((info: Parameters<HttpResponseResolver<{ branchId: string }, CreateProductionOrderRequest>>[0]) => Promise<ProductionOrder> | ProductionOrder), options?: RequestHandlerOptions) => {
  return http.post<{ branchId: string }, CreateProductionOrderRequest>('*/production/branches/:branchId/orders', async (info: Parameters<HttpResponseResolver<{ branchId: string }, CreateProductionOrderRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateProductionOrderResponseMock(),
      { status: 201
      })
  }, options)
}

export const getGetProductionPlanMockHandler = (overrideResponse?: ProductionPlanRow[] | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<ProductionPlanRow[]> | ProductionPlanRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/production/branches/:branchId/plan', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetProductionPlanResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetStockAgeMockHandler = (overrideResponse?: StockAgeRow[] | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<StockAgeRow[]> | StockAgeRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/production/branches/:branchId/stock-age', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetStockAgeResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetFactoryTodayMockHandler = (overrideResponse?: FactoryToday | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<FactoryToday> | FactoryToday), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/production/branches/:branchId/today', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetFactoryTodayResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUpdateProductionItemMockHandler = (overrideResponse?: ProductionProduct | ((info: Parameters<HttpResponseResolver<{ orgIngredientId: string }, UpdateProductionItemRequest>>[0]) => Promise<ProductionProduct> | ProductionProduct), options?: RequestHandlerOptions) => {
  return http.patch<{ orgIngredientId: string }, UpdateProductionItemRequest>('*/production/items/:orgIngredientId', async (info: Parameters<HttpResponseResolver<{ orgIngredientId: string }, UpdateProductionItemRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdateProductionItemResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetProductionOrderMockHandler = (overrideResponse?: ProductionOrder | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<ProductionOrder> | ProductionOrder), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/production/orders/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetProductionOrderResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUpdateProductionOrderMockHandler = (overrideResponse?: ProductionOrder | ((info: Parameters<HttpResponseResolver<{ id: string }, UpdateProductionOrderRequest>>[0]) => Promise<ProductionOrder> | ProductionOrder), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, UpdateProductionOrderRequest>('*/production/orders/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, UpdateProductionOrderRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdateProductionOrderResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCancelProductionOrderMockHandler = (overrideResponse?: ProductionOrder | ((info: Parameters<HttpResponseResolver<{ id: string }, CancelProductionRequest>>[0]) => Promise<ProductionOrder> | ProductionOrder), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, CancelProductionRequest>('*/production/orders/:id/cancel', async (info: Parameters<HttpResponseResolver<{ id: string }, CancelProductionRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCancelProductionOrderResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCompleteProductionOrderMockHandler = (overrideResponse?: ProductionCompleted | ((info: Parameters<HttpResponseResolver<{ id: string }, CompleteProductionRequest>>[0]) => Promise<ProductionCompleted> | ProductionCompleted), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, CompleteProductionRequest>('*/production/orders/:id/complete', async (info: Parameters<HttpResponseResolver<{ id: string }, CompleteProductionRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCompleteProductionOrderResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetProductionLabelsMockHandler = (overrideResponse?: Blob | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<Blob> | Blob), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/production/orders/:id/labels', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {

  const binaryBody = overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetProductionLabelsResponseMock();
    return new HttpResponse(binaryBody,
      { status: 200,
        headers: { 'Content-Type': 'application/pdf' }
      })
  }, options)
}

export const getPreviewProductionOrderMockHandler = (overrideResponse?: ProductionPreview | ((info: Parameters<HttpResponseResolver<{ id: string }, CompleteProductionRequest>>[0]) => Promise<ProductionPreview> | ProductionPreview), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, CompleteProductionRequest>('*/production/orders/:id/preview', async (info: Parameters<HttpResponseResolver<{ id: string }, CompleteProductionRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPreviewProductionOrderResponseMock(),
      { status: 200
      })
  }, options)
}

export const getStartProductionOrderMockHandler = (overrideResponse?: ProductionOrder | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<ProductionOrder> | ProductionOrder), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }>('*/production/orders/:id/start', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getStartProductionOrderResponseMock(),
      { status: 200
      })
  }, options)
}

export const getVoidProductionOrderMockHandler = (overrideResponse?: ProductionOrder | ((info: Parameters<HttpResponseResolver<{ id: string }, VoidProductionRequest>>[0]) => Promise<ProductionOrder> | ProductionOrder), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, VoidProductionRequest>('*/production/orders/:id/void', async (info: Parameters<HttpResponseResolver<{ id: string }, VoidProductionRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getVoidProductionOrderResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListProductionBomsMockHandler = (overrideResponse?: ProductionBom[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<ProductionBom[]> | ProductionBom[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/production/orgs/:orgId/boms', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListProductionBomsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateProductionBomMockHandler = (overrideResponse?: ProductionBom | ((info: Parameters<HttpResponseResolver<{ orgId: string }, CreateBomRequest>>[0]) => Promise<ProductionBom> | ProductionBom), options?: RequestHandlerOptions) => {
  return http.post<{ orgId: string }, CreateBomRequest>('*/production/orgs/:orgId/boms', async (info: Parameters<HttpResponseResolver<{ orgId: string }, CreateBomRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateProductionBomResponseMock(),
      { status: 201
      })
  }, options)
}

export const getListProductionLocationsMockHandler = (overrideResponse?: ProductionLocation[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<ProductionLocation[]> | ProductionLocation[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/production/orgs/:orgId/locations', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListProductionLocationsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListProductionProductsMockHandler = (overrideResponse?: ProductionProduct[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<ProductionProduct[]> | ProductionProduct[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/production/orgs/:orgId/products', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListProductionProductsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getProductionReportConsumptionMockHandler = (overrideResponse?: ConsumptionReportRow[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<ConsumptionReportRow[]> | ConsumptionReportRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/production/orgs/:orgId/reports/consumption', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getProductionReportConsumptionResponseMock(),
      { status: 200
      })
  }, options)
}

export const getProductionReportCostTrendMockHandler = (overrideResponse?: CostTrendReportRow[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<CostTrendReportRow[]> | CostTrendReportRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/production/orgs/:orgId/reports/cost-trend', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getProductionReportCostTrendResponseMock(),
      { status: 200
      })
  }, options)
}

export const getProductionReportOutputMockHandler = (overrideResponse?: OutputReportRow[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<OutputReportRow[]> | OutputReportRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/production/orgs/:orgId/reports/output', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getProductionReportOutputResponseMock(),
      { status: 200
      })
  }, options)
}

export const getProductionReportVarianceMockHandler = (overrideResponse?: VarianceReportRow[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<VarianceReportRow[]> | VarianceReportRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/production/orgs/:orgId/reports/variance', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getProductionReportVarianceResponseMock(),
      { status: 200
      })
  }, options)
}

export const getProductionReportYieldMockHandler = (overrideResponse?: YieldReportRow[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<YieldReportRow[]> | YieldReportRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/production/orgs/:orgId/reports/yield', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getProductionReportYieldResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBookingBranchesMockHandler = (overrideResponse?: PublicBookingBranch[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<PublicBookingBranch[]> | PublicBookingBranch[]), options?: RequestHandlerOptions) => {
  return http.get('*/public/booking-branches', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBookingBranchesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreatePublicBookingMockHandler = (overrideResponse?: PublicBookingView | ((info: Parameters<HttpResponseResolver<PathParams, PublicBookingInput>>[0]) => Promise<PublicBookingView> | PublicBookingView), options?: RequestHandlerOptions) => {
  return http.post<PathParams, PublicBookingInput>('*/public/bookings', async (info: Parameters<HttpResponseResolver<PathParams, PublicBookingInput>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreatePublicBookingResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetPublicBookingMockHandler = (overrideResponse?: PublicBookingView | ((info: Parameters<HttpResponseResolver<{ token: string }>>[0]) => Promise<PublicBookingView> | PublicBookingView), options?: RequestHandlerOptions) => {
  return http.get<{ token: string }>('*/public/bookings/:token', async (info: Parameters<HttpResponseResolver<{ token: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetPublicBookingResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUpdatePublicBookingMockHandler = (overrideResponse?: PublicBookingView | ((info: Parameters<HttpResponseResolver<{ token: string }, PublicBookingChange>>[0]) => Promise<PublicBookingView> | PublicBookingView), options?: RequestHandlerOptions) => {
  return http.patch<{ token: string }, PublicBookingChange>('*/public/bookings/:token', async (info: Parameters<HttpResponseResolver<{ token: string }, PublicBookingChange>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdatePublicBookingResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCancelPublicBookingMockHandler = (overrideResponse?: PublicBookingView | ((info: Parameters<HttpResponseResolver<{ token: string }>>[0]) => Promise<PublicBookingView> | PublicBookingView), options?: RequestHandlerOptions) => {
  return http.post<{ token: string }>('*/public/bookings/:token/cancel', async (info: Parameters<HttpResponseResolver<{ token: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCancelPublicBookingResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPublicBranchesMockHandler = (overrideResponse?: PublicBranch[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<PublicBranch[]> | PublicBranch[]), options?: RequestHandlerOptions) => {
  return http.get('*/public/branches', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPublicBranchesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBookingInfoMockHandler = (overrideResponse?: PublicBookingInfo | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<PublicBookingInfo> | PublicBookingInfo), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/public/branches/:id/booking-info', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBookingInfoResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBookingSlotsMockHandler = (overrideResponse?: PublicSlots | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<PublicSlots> | PublicSlots), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/public/branches/:id/booking-slots', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBookingSlotsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPublicBranchCartQuoteMockHandler = (overrideResponse?: CartQuote | ((info: Parameters<HttpResponseResolver<{ id: string }, PublicCartQuoteRequest>>[0]) => Promise<CartQuote> | CartQuote), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, PublicCartQuoteRequest>('*/public/branches/:id/cart-quote', async (info: Parameters<HttpResponseResolver<{ id: string }, PublicCartQuoteRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPublicBranchCartQuoteResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeliveryQuoteMockHandler = (overrideResponse?: QuoteResponse | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<QuoteResponse> | QuoteResponse), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/public/branches/:id/delivery-quote', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getDeliveryQuoteResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPublicMenuMockHandler = (overrideResponse?: DeliveryMenu | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<DeliveryMenu> | DeliveryMenu), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/public/branches/:id/menu', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPublicMenuResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateDeliveryOrderMockHandler = (overrideResponse?: DeliveryOrder | ((info: Parameters<HttpResponseResolver<PathParams, DeliveryOrderInput>>[0]) => Promise<DeliveryOrder> | DeliveryOrder), options?: RequestHandlerOptions) => {
  return http.post<PathParams, DeliveryOrderInput>('*/public/delivery-orders', async (info: Parameters<HttpResponseResolver<PathParams, DeliveryOrderInput>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateDeliveryOrderResponseMock(),
      { status: 201
      })
  }, options)
}

export const getGuestOrderHistoryMockHandler = (overrideResponse?: OrderHistorySummary[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<OrderHistorySummary[]> | OrderHistorySummary[]), options?: RequestHandlerOptions) => {
  return http.get('*/public/delivery-orders/history', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGuestOrderHistoryResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGuestPastLocationsMockHandler = (overrideResponse?: GuestSavedLocation[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<GuestSavedLocation[]> | GuestSavedLocation[]), options?: RequestHandlerOptions) => {
  return http.get('*/public/delivery-orders/past-locations', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGuestPastLocationsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getTrackDeliveryOrderMockHandler = (overrideResponse?: DeliveryTracking | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<DeliveryTracking> | DeliveryTracking), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/public/delivery-orders/:id/track', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getTrackDeliveryOrderResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPublicGeocodeMockHandler = (overrideResponse?: Place[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<Place[]> | Place[]), options?: RequestHandlerOptions) => {
  return http.get('*/public/geocode', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPublicGeocodeResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPublicLoyaltyCardHeroMockHandler = (overrideResponse?: Blob | ((info: Parameters<HttpResponseResolver<{ orgId: string; revision: string; state: string }>>[0]) => Promise<Blob> | Blob), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string; revision: string; state: string }>('*/public/loyalty/brand/:orgId/card/:revision/:state', async (info: Parameters<HttpResponseResolver<{ orgId: string; revision: string; state: string }>>[0]) => {

  const binaryBody = overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPublicLoyaltyCardHeroResponseMock();
    return new HttpResponse(binaryBody,
      { status: 200,
        headers: { 'Content-Type': 'image/png' }
      })
  }, options)
}

export const getLoyaltyCardMockHandler = (overrideResponse?: CardView | ((info: Parameters<HttpResponseResolver<{ token: string }>>[0]) => Promise<CardView> | CardView), options?: RequestHandlerOptions) => {
  return http.get<{ token: string }>('*/public/loyalty/card/:token', async (info: Parameters<HttpResponseResolver<{ token: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getLoyaltyCardResponseMock(),
      { status: 200
      })
  }, options)
}

export const getLoyaltyCardOrdersMockHandler = (overrideResponse?: PastOrders | ((info: Parameters<HttpResponseResolver<{ token: string }>>[0]) => Promise<PastOrders> | PastOrders), options?: RequestHandlerOptions) => {
  return http.get<{ token: string }>('*/public/loyalty/card/:token/orders', async (info: Parameters<HttpResponseResolver<{ token: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getLoyaltyCardOrdersResponseMock(),
      { status: 200
      })
  }, options)
}

export const getSetLoyaltyCardPreferencesMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ token: string }, CardPreferences>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.post<{ token: string }, CardPreferences>('*/public/loyalty/card/:token/preferences', async (info: Parameters<HttpResponseResolver<{ token: string }, CardPreferences>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getLoyaltyCardQrMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ token: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.get<{ token: string }>('*/public/loyalty/card/:token/qr.png', async (info: Parameters<HttpResponseResolver<{ token: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getLoyaltyCardTapLinkMockHandler = (overrideResponse?: TapLinkResult | ((info: Parameters<HttpResponseResolver<{ token: string }>>[0]) => Promise<TapLinkResult> | TapLinkResult), options?: RequestHandlerOptions) => {
  return http.post<{ token: string }>('*/public/loyalty/card/:token/tap-link', async (info: Parameters<HttpResponseResolver<{ token: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getLoyaltyCardTapLinkResponseMock(),
      { status: 200
      })
  }, options)
}

export const getLoyaltyJoinMockHandler = (overrideResponse?: JoinResult | ((info: Parameters<HttpResponseResolver<PathParams, JoinInput>>[0]) => Promise<JoinResult> | JoinResult), options?: RequestHandlerOptions) => {
  return http.post<PathParams, JoinInput>('*/public/loyalty/join', async (info: Parameters<HttpResponseResolver<PathParams, JoinInput>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getLoyaltyJoinResponseMock(),
      { status: 200
      })
  }, options)
}

export const getLoyaltyJoinInfoMockHandler = (overrideResponse?: JoinInfo | ((info: Parameters<HttpResponseResolver>[0]) => Promise<JoinInfo> | JoinInfo), options?: RequestHandlerOptions) => {
  return http.get('*/public/loyalty/join-info', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getLoyaltyJoinInfoResponseMock(),
      { status: 200
      })
  }, options)
}

export const getLoyaltyApplePassMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ token: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.get<{ token: string }>('*/public/loyalty/pass/:token/apple.pkpass', async (info: Parameters<HttpResponseResolver<{ token: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getLoyaltyTapLinkMockHandler = (overrideResponse?: TapLinkResult | ((info: Parameters<HttpResponseResolver<PathParams, TapLinkInput>>[0]) => Promise<TapLinkResult> | TapLinkResult), options?: RequestHandlerOptions) => {
  return http.post<PathParams, TapLinkInput>('*/public/loyalty/tap-link', async (info: Parameters<HttpResponseResolver<PathParams, TapLinkInput>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getLoyaltyTapLinkResponseMock(),
      { status: 200
      })
  }, options)
}

export const getLoyaltyTapUnlinkMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete('*/public/loyalty/tap-link', async (info: Parameters<HttpResponseResolver>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getLoyaltyTapStandMockHandler = (overrideResponse?: TapStandInfo | ((info: Parameters<HttpResponseResolver<{ code: string }>>[0]) => Promise<TapStandInfo> | TapStandInfo), options?: RequestHandlerOptions) => {
  return http.get<{ code: string }>('*/public/loyalty/tap-stand/:code', async (info: Parameters<HttpResponseResolver<{ code: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getLoyaltyTapStandResponseMock(),
      { status: 200
      })
  }, options)
}

export const getLoyaltyTapMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver<{ code: string }>>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.get<{ code: string }>('*/public/loyalty/tap/:code', async (info: Parameters<HttpResponseResolver<{ code: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getPublicMenuDisplayMockHandler = (overrideResponse?: PublicMenuDisplay | ((info: Parameters<HttpResponseResolver>[0]) => Promise<PublicMenuDisplay> | PublicMenuDisplay), options?: RequestHandlerOptions) => {
  return http.get('*/public/menu-display', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPublicMenuDisplayResponseMock(),
      { status: 200
      })
  }, options)
}

export const getOrderFlowTrackMockHandler = (overrideResponse?: FlowTrack | ((info: Parameters<HttpResponseResolver<{ token: string }>>[0]) => Promise<FlowTrack> | FlowTrack), options?: RequestHandlerOptions) => {
  return http.get<{ token: string }>('*/public/order-flow/:token', async (info: Parameters<HttpResponseResolver<{ token: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getOrderFlowTrackResponseMock(),
      { status: 200
      })
  }, options)
}

export const getOrderNowContextMockHandler = (overrideResponse?: OrderNowContext | ((info: Parameters<HttpResponseResolver<{ token: string }>>[0]) => Promise<OrderNowContext> | OrderNowContext), options?: RequestHandlerOptions) => {
  return http.get<{ token: string }>('*/public/order-now/:token', async (info: Parameters<HttpResponseResolver<{ token: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getOrderNowContextResponseMock(),
      { status: 200
      })
  }, options)
}

export const getOrderNowCombineMockHandler = (overrideResponse?: ReplaceIdentityResponse | ((info: Parameters<HttpResponseResolver<{ token: string }, ReplaceIdentityRequest>>[0]) => Promise<ReplaceIdentityResponse> | ReplaceIdentityResponse), options?: RequestHandlerOptions) => {
  return http.post<{ token: string }, ReplaceIdentityRequest>('*/public/order-now/:token/combine', async (info: Parameters<HttpResponseResolver<{ token: string }, ReplaceIdentityRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getOrderNowCombineResponseMock(),
      { status: 200
      })
  }, options)
}

export const getOrderNowReplaceIdentityMockHandler = (overrideResponse?: ReplaceIdentityResponse | ((info: Parameters<HttpResponseResolver<{ token: string }, ReplaceIdentityRequest>>[0]) => Promise<ReplaceIdentityResponse> | ReplaceIdentityResponse), options?: RequestHandlerOptions) => {
  return http.post<{ token: string }, ReplaceIdentityRequest>('*/public/order-now/:token/replace-identity', async (info: Parameters<HttpResponseResolver<{ token: string }, ReplaceIdentityRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getOrderNowReplaceIdentityResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPublicOrgBrandMockHandler = (overrideResponse?: PublicBrand | ((info: Parameters<HttpResponseResolver>[0]) => Promise<PublicBrand> | PublicBrand), options?: RequestHandlerOptions) => {
  return http.get('*/public/orgs/brand', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPublicOrgBrandResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPublicOrgFaviconMockHandler = (overrideResponse?: Blob | ((info: Parameters<HttpResponseResolver>[0]) => Promise<Blob> | Blob), options?: RequestHandlerOptions) => {
  return http.get('*/public/orgs/favicon', async (info: Parameters<HttpResponseResolver>[0]) => {

  const binaryBody = overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPublicOrgFaviconResponseMock();
    return new HttpResponse(binaryBody,
      { status: 200,
        headers: { 'Content-Type': 'image/png' }
      })
  }, options)
}

export const getPublicOrgLinksMockHandler = (overrideResponse?: PublicLinksPage | ((info: Parameters<HttpResponseResolver>[0]) => Promise<PublicLinksPage> | PublicLinksPage), options?: RequestHandlerOptions) => {
  return http.get('*/public/orgs/links', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPublicOrgLinksResponseMock(),
      { status: 200
      })
  }, options)
}

export const getOtpRequestMockHandler = (overrideResponse?: OtpRequestResponse | ((info: Parameters<HttpResponseResolver<PathParams, OtpRequestInput>>[0]) => Promise<OtpRequestResponse> | OtpRequestResponse), options?: RequestHandlerOptions) => {
  return http.post<PathParams, OtpRequestInput>('*/public/otp/request', async (info: Parameters<HttpResponseResolver<PathParams, OtpRequestInput>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getOtpRequestResponseMock(),
      { status: 200
      })
  }, options)
}

export const getOtpVerifyMockHandler = (overrideResponse?: OtpVerifyResponse | ((info: Parameters<HttpResponseResolver<PathParams, OtpVerifyInput>>[0]) => Promise<OtpVerifyResponse> | OtpVerifyResponse), options?: RequestHandlerOptions) => {
  return http.post<PathParams, OtpVerifyInput>('*/public/otp/verify', async (info: Parameters<HttpResponseResolver<PathParams, OtpVerifyInput>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getOtpVerifyResponseMock(),
      { status: 200
      })
  }, options)
}

export const getSignupMockHandler = (overrideResponse?: SignupResponse | ((info: Parameters<HttpResponseResolver<PathParams, SignupRequest>>[0]) => Promise<SignupResponse> | SignupResponse), options?: RequestHandlerOptions) => {
  return http.post<PathParams, SignupRequest>('*/public/signup', async (info: Parameters<HttpResponseResolver<PathParams, SignupRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getSignupResponseMock(),
      { status: 201
      })
  }, options)
}

export const getSignupOtpMockHandler = (overrideResponse?: SignupOtpResponse | ((info: Parameters<HttpResponseResolver<PathParams, SignupOtpRequest>>[0]) => Promise<SignupOtpResponse> | SignupOtpResponse), options?: RequestHandlerOptions) => {
  return http.post<PathParams, SignupOtpRequest>('*/public/signup/otp', async (info: Parameters<HttpResponseResolver<PathParams, SignupOtpRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getSignupOtpResponseMock(),
      { status: 200
      })
  }, options)
}

export const getSignupVerifyMockHandler = (overrideResponse?: SignupVerifyResponse | ((info: Parameters<HttpResponseResolver<PathParams, SignupVerifyRequest>>[0]) => Promise<SignupVerifyResponse> | SignupVerifyResponse), options?: RequestHandlerOptions) => {
  return http.post<PathParams, SignupVerifyRequest>('*/public/signup/verify', async (info: Parameters<HttpResponseResolver<PathParams, SignupVerifyRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getSignupVerifyResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPublicTableOrderMockHandler = (overrideResponse?: PublicTableBill | ((info: Parameters<HttpResponseResolver<PathParams, TableOrderRequest>>[0]) => Promise<PublicTableBill> | PublicTableBill), options?: RequestHandlerOptions) => {
  return http.post<PathParams, TableOrderRequest>('*/public/table-orders', async (info: Parameters<HttpResponseResolver<PathParams, TableOrderRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPublicTableOrderResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPublicTableMockHandler = (overrideResponse?: PublicTable | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<PublicTable> | PublicTable), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/public/tables/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPublicTableResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPublicTableCartQuoteMockHandler = (overrideResponse?: CartQuote | ((info: Parameters<HttpResponseResolver<{ id: string }, PublicCartQuoteRequest>>[0]) => Promise<CartQuote> | CartQuote), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, PublicCartQuoteRequest>('*/public/tables/:id/cart-quote', async (info: Parameters<HttpResponseResolver<{ id: string }, PublicCartQuoteRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPublicTableCartQuoteResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPublicTableMenuMockHandler = (overrideResponse?: DeliveryMenu | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<DeliveryMenu> | DeliveryMenu), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/public/tables/:id/menu', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPublicTableMenuResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPublicTenantShellMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.get('*/public/tenant-shell', async (info: Parameters<HttpResponseResolver>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getListPurchaseOrdersMockHandler = (overrideResponse?: PurchaseOrder[] | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<PurchaseOrder[]> | PurchaseOrder[]), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/purchasing/branches/:branchId/orders', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListPurchaseOrdersResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreatePurchaseOrderMockHandler = (overrideResponse?: PurchaseOrderFull | ((info: Parameters<HttpResponseResolver<{ branchId: string }, CreatePurchaseOrderRequest>>[0]) => Promise<PurchaseOrderFull> | PurchaseOrderFull), options?: RequestHandlerOptions) => {
  return http.post<{ branchId: string }, CreatePurchaseOrderRequest>('*/purchasing/branches/:branchId/orders', async (info: Parameters<HttpResponseResolver<{ branchId: string }, CreatePurchaseOrderRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreatePurchaseOrderResponseMock(),
      { status: 201
      })
  }, options)
}

export const getReorderSuggestionsMockHandler = (overrideResponse?: ReorderSuggestion[] | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<ReorderSuggestion[]> | ReorderSuggestion[]), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/purchasing/branches/:branchId/reorder-suggestions', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getReorderSuggestionsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListPurchaseReturnsMockHandler = (overrideResponse?: GoodsReceipt[] | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<GoodsReceipt[]> | GoodsReceipt[]), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/purchasing/branches/:branchId/returns', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListPurchaseReturnsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateReturnMockHandler = (overrideResponse?: GoodsReceipt | ((info: Parameters<HttpResponseResolver<{ branchId: string }, CreateReturnRequest>>[0]) => Promise<GoodsReceipt> | GoodsReceipt), options?: RequestHandlerOptions) => {
  return http.post<{ branchId: string }, CreateReturnRequest>('*/purchasing/branches/:branchId/returns', async (info: Parameters<HttpResponseResolver<{ branchId: string }, CreateReturnRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateReturnResponseMock(),
      { status: 201
      })
  }, options)
}

export const getGetSupplierDocMockHandler = (overrideResponse?: SupplierDocFull | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<SupplierDocFull> | SupplierDocFull), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/purchasing/docs/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetSupplierDocResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUpdateSupplierDocMockHandler = (overrideResponse?: SupplierDocFull | ((info: Parameters<HttpResponseResolver<{ id: string }, UpdateSupplierDoc>>[0]) => Promise<SupplierDocFull> | SupplierDocFull), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, UpdateSupplierDoc>('*/purchasing/docs/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, UpdateSupplierDoc>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdateSupplierDocResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutDocAllocationsMockHandler = (overrideResponse?: SupplierDocFull | ((info: Parameters<HttpResponseResolver<{ id: string }, PutAllocations>>[0]) => Promise<SupplierDocFull> | SupplierDocFull), options?: RequestHandlerOptions) => {
  return http.put<{ id: string }, PutAllocations>('*/purchasing/docs/:id/allocations', async (info: Parameters<HttpResponseResolver<{ id: string }, PutAllocations>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutDocAllocationsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCancelSupplierDocMockHandler = (overrideResponse?: SupplierDocFull | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<SupplierDocFull> | SupplierDocFull), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }>('*/purchasing/docs/:id/cancel', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCancelSupplierDocResponseMock(),
      { status: 200
      })
  }, options)
}

export const getHoldSupplierDocMockHandler = (overrideResponse?: SupplierDocFull | ((info: Parameters<HttpResponseResolver<{ id: string }, HoldRequest>>[0]) => Promise<SupplierDocFull> | SupplierDocFull), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, HoldRequest>('*/purchasing/docs/:id/hold', async (info: Parameters<HttpResponseResolver<{ id: string }, HoldRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getHoldSupplierDocResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetDocMatchMockHandler = (overrideResponse?: DocMatch | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<DocMatch> | DocMatch), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/purchasing/docs/:id/match', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetDocMatchResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPostSupplierDocMockHandler = (overrideResponse?: SupplierDocFull | ((info: Parameters<HttpResponseResolver<{ id: string }, PostDocRequest>>[0]) => Promise<SupplierDocFull> | SupplierDocFull), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, PostDocRequest>('*/purchasing/docs/:id/post', async (info: Parameters<HttpResponseResolver<{ id: string }, PostDocRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPostSupplierDocResponseMock(),
      { status: 200
      })
  }, options)
}

export const getReverseSupplierDocMockHandler = (overrideResponse?: ReverseDocResult | ((info: Parameters<HttpResponseResolver<{ id: string }, ReverseRequest>>[0]) => Promise<ReverseDocResult> | ReverseDocResult), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, ReverseRequest>('*/purchasing/docs/:id/reverse', async (info: Parameters<HttpResponseResolver<{ id: string }, ReverseRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getReverseSupplierDocResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetPurchaseOrderMockHandler = (overrideResponse?: PurchaseOrderFull | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<PurchaseOrderFull> | PurchaseOrderFull), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/purchasing/orders/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetPurchaseOrderResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUpdatePurchaseOrderMockHandler = (overrideResponse?: PurchaseOrderFull | ((info: Parameters<HttpResponseResolver<{ id: string }, UpdatePurchaseOrderRequest>>[0]) => Promise<PurchaseOrderFull> | PurchaseOrderFull), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, UpdatePurchaseOrderRequest>('*/purchasing/orders/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, UpdatePurchaseOrderRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdatePurchaseOrderResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListPurchaseOrderAlternativesMockHandler = (overrideResponse?: PurchaseOrder[] | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<PurchaseOrder[]> | PurchaseOrder[]), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/purchasing/orders/:id/alternatives', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListPurchaseOrderAlternativesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getApprovePurchaseOrderMockHandler = (overrideResponse?: PurchaseOrderFull | ((info: Parameters<HttpResponseResolver<{ id: string }, ApprovePurchaseOrderRequest>>[0]) => Promise<PurchaseOrderFull> | PurchaseOrderFull), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, ApprovePurchaseOrderRequest>('*/purchasing/orders/:id/approve', async (info: Parameters<HttpResponseResolver<{ id: string }, ApprovePurchaseOrderRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getApprovePurchaseOrderResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCancelPurchaseOrderMockHandler = (overrideResponse?: PurchaseOrder | ((info: Parameters<HttpResponseResolver<{ id: string }, CancelPurchaseOrderRequest | null>>[0]) => Promise<PurchaseOrder> | PurchaseOrder), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, CancelPurchaseOrderRequest | null>('*/purchasing/orders/:id/cancel', async (info: Parameters<HttpResponseResolver<{ id: string }, CancelPurchaseOrderRequest | null>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCancelPurchaseOrderResponseMock(),
      { status: 200
      })
  }, options)
}

export const getClosePurchaseOrderShortMockHandler = (overrideResponse?: PurchaseOrderFull | ((info: Parameters<HttpResponseResolver<{ id: string }, ClosePurchaseOrderShortRequest>>[0]) => Promise<PurchaseOrderFull> | PurchaseOrderFull), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, ClosePurchaseOrderShortRequest>('*/purchasing/orders/:id/close-short', async (info: Parameters<HttpResponseResolver<{ id: string }, ClosePurchaseOrderShortRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getClosePurchaseOrderShortResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListPoReceiptsMockHandler = (overrideResponse?: GoodsReceipt[] | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<GoodsReceipt[]> | GoodsReceipt[]), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/purchasing/orders/:id/receipts', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListPoReceiptsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getReceivePurchaseOrderMockHandler = (overrideResponse?: PurchaseOrderFull | ((info: Parameters<HttpResponseResolver<{ id: string }, ReceivePurchaseOrderRequest>>[0]) => Promise<PurchaseOrderFull> | PurchaseOrderFull), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, ReceivePurchaseOrderRequest>('*/purchasing/orders/:id/receive', async (info: Parameters<HttpResponseResolver<{ id: string }, ReceivePurchaseOrderRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getReceivePurchaseOrderResponseMock(),
      { status: 200
      })
  }, options)
}

export const getRejectPurchaseOrderMockHandler = (overrideResponse?: PurchaseOrderFull | ((info: Parameters<HttpResponseResolver<{ id: string }, RejectPurchaseOrderRequest>>[0]) => Promise<PurchaseOrderFull> | PurchaseOrderFull), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, RejectPurchaseOrderRequest>('*/purchasing/orders/:id/reject', async (info: Parameters<HttpResponseResolver<{ id: string }, RejectPurchaseOrderRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getRejectPurchaseOrderResponseMock(),
      { status: 200
      })
  }, options)
}

export const getSendPurchaseOrderMockHandler = (overrideResponse?: PurchaseOrderFull | ((info: Parameters<HttpResponseResolver<{ id: string }, SendPurchaseOrderRequest>>[0]) => Promise<PurchaseOrderFull> | PurchaseOrderFull), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, SendPurchaseOrderRequest>('*/purchasing/orders/:id/send', async (info: Parameters<HttpResponseResolver<{ id: string }, SendPurchaseOrderRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getSendPurchaseOrderResponseMock(),
      { status: 200
      })
  }, options)
}

export const getSubmitPurchaseOrderMockHandler = (overrideResponse?: PurchaseOrder | ((info: Parameters<HttpResponseResolver<{ id: string }, SubmitPurchaseOrderRequest | null>>[0]) => Promise<PurchaseOrder> | PurchaseOrder), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, SubmitPurchaseOrderRequest | null>('*/purchasing/orders/:id/submit', async (info: Parameters<HttpResponseResolver<{ id: string }, SubmitPurchaseOrderRequest | null>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getSubmitPurchaseOrderResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetPayablesAgingMockHandler = (overrideResponse?: AgingReport | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<AgingReport> | AgingReport), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/purchasing/orgs/:orgId/aging', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetPayablesAgingResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListSupplierDocsMockHandler = (overrideResponse?: SupplierDocPage | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<SupplierDocPage> | SupplierDocPage), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/purchasing/orgs/:orgId/docs', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListSupplierDocsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateSupplierDocMockHandler = (overrideResponse?: SupplierDocFull | ((info: Parameters<HttpResponseResolver<{ orgId: string }, CreateSupplierDoc>>[0]) => Promise<SupplierDocFull> | SupplierDocFull), options?: RequestHandlerOptions) => {
  return http.post<{ orgId: string }, CreateSupplierDoc>('*/purchasing/orgs/:orgId/docs', async (info: Parameters<HttpResponseResolver<{ orgId: string }, CreateSupplierDoc>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateSupplierDocResponseMock(),
      { status: 201
      })
  }, options)
}

export const getBillFromOrdersMockHandler = (overrideResponse?: SupplierDocFull | ((info: Parameters<HttpResponseResolver<{ orgId: string }, BillFromOrders>>[0]) => Promise<SupplierDocFull> | SupplierDocFull), options?: RequestHandlerOptions) => {
  return http.post<{ orgId: string }, BillFromOrders>('*/purchasing/orgs/:orgId/docs/from-orders', async (info: Parameters<HttpResponseResolver<{ orgId: string }, BillFromOrders>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBillFromOrdersResponseMock(),
      { status: 201
      })
  }, options)
}

export const getGetPayablesDueMockHandler = (overrideResponse?: DueSchedule | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<DueSchedule> | DueSchedule), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/purchasing/orgs/:orgId/due', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetPayablesDueResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListPurchaseLastPricesMockHandler = (overrideResponse?: LastPrice[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<LastPrice[]> | LastPrice[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/purchasing/orgs/:orgId/last-prices', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListPurchaseLastPricesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetPayablesLedgerMockHandler = (overrideResponse?: LedgerRow[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<LedgerRow[]> | LedgerRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/purchasing/orgs/:orgId/ledger', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetPayablesLedgerResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListOrgPurchaseOrdersMockHandler = (overrideResponse?: PurchaseOrder[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<PurchaseOrder[]> | PurchaseOrder[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/purchasing/orgs/:orgId/orders', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListOrgPurchaseOrdersResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListPaymentTermsMockHandler = (overrideResponse?: PaymentTerm[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<PaymentTerm[]> | PaymentTerm[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/purchasing/orgs/:orgId/payment-terms', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListPaymentTermsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreatePaymentTermMockHandler = (overrideResponse?: PaymentTerm | ((info: Parameters<HttpResponseResolver<{ orgId: string }, PaymentTermInput>>[0]) => Promise<PaymentTerm> | PaymentTerm), options?: RequestHandlerOptions) => {
  return http.post<{ orgId: string }, PaymentTermInput>('*/purchasing/orgs/:orgId/payment-terms', async (info: Parameters<HttpResponseResolver<{ orgId: string }, PaymentTermInput>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreatePaymentTermResponseMock(),
      { status: 201
      })
  }, options)
}

export const getListSupplierPaymentsMockHandler = (overrideResponse?: SupplierPaymentPage | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<SupplierPaymentPage> | SupplierPaymentPage), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/purchasing/orgs/:orgId/payments', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListSupplierPaymentsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateSupplierPaymentMockHandler = (overrideResponse?: SupplierPayment | ((info: Parameters<HttpResponseResolver<{ orgId: string }, CreateSupplierPayment>>[0]) => Promise<SupplierPayment> | SupplierPayment), options?: RequestHandlerOptions) => {
  return http.post<{ orgId: string }, CreateSupplierPayment>('*/purchasing/orgs/:orgId/payments', async (info: Parameters<HttpResponseResolver<{ orgId: string }, CreateSupplierPayment>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateSupplierPaymentResponseMock(),
      { status: 201
      })
  }, options)
}

export const getScheduleSupplierPaymentsMockHandler = (overrideResponse?: SupplierPayment[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }, SchedulePayments>>[0]) => Promise<SupplierPayment[]> | SupplierPayment[]), options?: RequestHandlerOptions) => {
  return http.post<{ orgId: string }, SchedulePayments>('*/purchasing/orgs/:orgId/payments/schedule', async (info: Parameters<HttpResponseResolver<{ orgId: string }, SchedulePayments>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getScheduleSupplierPaymentsResponseMock(),
      { status: 201
      })
  }, options)
}

export const getGetPurchasePriceMockHandler = (overrideResponse?: PriceQuote | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<PriceQuote> | PriceQuote), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/purchasing/orgs/:orgId/price', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetPurchasePriceResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListPriceLinesMockHandler = (overrideResponse?: SupplierPriceLine[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<SupplierPriceLine[]> | SupplierPriceLine[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/purchasing/orgs/:orgId/price-lines', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListPriceLinesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreatePriceLineMockHandler = (overrideResponse?: SupplierPriceLine | ((info: Parameters<HttpResponseResolver<{ orgId: string }, CreatePriceLineRequest>>[0]) => Promise<SupplierPriceLine> | SupplierPriceLine), options?: RequestHandlerOptions) => {
  return http.post<{ orgId: string }, CreatePriceLineRequest>('*/purchasing/orgs/:orgId/price-lines', async (info: Parameters<HttpResponseResolver<{ orgId: string }, CreatePriceLineRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreatePriceLineResponseMock(),
      { status: 201
      })
  }, options)
}

export const getReportPurchasesMockHandler = (overrideResponse?: PurchaseReportRow[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<PurchaseReportRow[]> | PurchaseReportRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/purchasing/orgs/:orgId/reports/by-supplier', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getReportPurchasesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getReportInputVatMockHandler = (overrideResponse?: InputVatRow[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<InputVatRow[]> | InputVatRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/purchasing/orgs/:orgId/reports/input-vat', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getReportInputVatResponseMock(),
      { status: 200
      })
  }, options)
}

export const getReportMatchExceptionsMockHandler = (overrideResponse?: MatchExceptions | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<MatchExceptions> | MatchExceptions), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/purchasing/orgs/:orgId/reports/match-exceptions', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getReportMatchExceptionsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getReportOpenPosMockHandler = (overrideResponse?: OpenPoRow[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<OpenPoRow[]> | OpenPoRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/purchasing/orgs/:orgId/reports/open-pos', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getReportOpenPosResponseMock(),
      { status: 200
      })
  }, options)
}

export const getReportSupplierPerformanceMockHandler = (overrideResponse?: SupplierPerformanceRow[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<SupplierPerformanceRow[]> | SupplierPerformanceRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/purchasing/orgs/:orgId/reports/performance', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getReportSupplierPerformanceResponseMock(),
      { status: 200
      })
  }, options)
}

export const getReportPpvMockHandler = (overrideResponse?: PpvRow[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<PpvRow[]> | PpvRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/purchasing/orgs/:orgId/reports/ppv', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getReportPpvResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetPurchasingSettingsMockHandler = (overrideResponse?: PurchasingSettings | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<PurchasingSettings> | PurchasingSettings), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/purchasing/orgs/:orgId/settings', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetPurchasingSettingsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutPurchasingSettingsMockHandler = (overrideResponse?: PurchasingSettings | ((info: Parameters<HttpResponseResolver<{ orgId: string }, UpdatePurchasingSettings>>[0]) => Promise<PurchasingSettings> | PurchasingSettings), options?: RequestHandlerOptions) => {
  return http.put<{ orgId: string }, UpdatePurchasingSettings>('*/purchasing/orgs/:orgId/settings', async (info: Parameters<HttpResponseResolver<{ orgId: string }, UpdatePurchasingSettings>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutPurchasingSettingsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListSupplierBalancesMockHandler = (overrideResponse?: SupplierBalances | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<SupplierBalances> | SupplierBalances), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/purchasing/orgs/:orgId/supplier-balances', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListSupplierBalancesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListSuppliersMockHandler = (overrideResponse?: Supplier[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<Supplier[]> | Supplier[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/purchasing/orgs/:orgId/suppliers', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListSuppliersResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateSupplierMockHandler = (overrideResponse?: Supplier | ((info: Parameters<HttpResponseResolver<{ orgId: string }, CreateSupplierRequest>>[0]) => Promise<Supplier> | Supplier), options?: RequestHandlerOptions) => {
  return http.post<{ orgId: string }, CreateSupplierRequest>('*/purchasing/orgs/:orgId/suppliers', async (info: Parameters<HttpResponseResolver<{ orgId: string }, CreateSupplierRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateSupplierResponseMock(),
      { status: 201
      })
  }, options)
}

export const getDeletePaymentTermMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/purchasing/payment-terms/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getUpdatePaymentTermMockHandler = (overrideResponse?: PaymentTerm | ((info: Parameters<HttpResponseResolver<{ id: string }, PaymentTermInput>>[0]) => Promise<PaymentTerm> | PaymentTerm), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, PaymentTermInput>('*/purchasing/payment-terms/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, PaymentTermInput>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdatePaymentTermResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetSupplierPaymentMockHandler = (overrideResponse?: SupplierPayment | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<SupplierPayment> | SupplierPayment), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/purchasing/payments/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetSupplierPaymentResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutPaymentAllocationsMockHandler = (overrideResponse?: SupplierPayment | ((info: Parameters<HttpResponseResolver<{ id: string }, PutAllocations>>[0]) => Promise<SupplierPayment> | SupplierPayment), options?: RequestHandlerOptions) => {
  return http.put<{ id: string }, PutAllocations>('*/purchasing/payments/:id/allocations', async (info: Parameters<HttpResponseResolver<{ id: string }, PutAllocations>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutPaymentAllocationsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCancelSupplierPaymentMockHandler = (overrideResponse?: SupplierPayment | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<SupplierPayment> | SupplierPayment), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }>('*/purchasing/payments/:id/cancel', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCancelSupplierPaymentResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPostSupplierPaymentMockHandler = (overrideResponse?: SupplierPayment | ((info: Parameters<HttpResponseResolver<{ id: string }, PostPaymentRequest>>[0]) => Promise<SupplierPayment> | SupplierPayment), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, PostPaymentRequest>('*/purchasing/payments/:id/post', async (info: Parameters<HttpResponseResolver<{ id: string }, PostPaymentRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPostSupplierPaymentResponseMock(),
      { status: 200
      })
  }, options)
}

export const getReverseSupplierPaymentMockHandler = (overrideResponse?: SupplierPayment | ((info: Parameters<HttpResponseResolver<{ id: string }, ReverseRequest>>[0]) => Promise<SupplierPayment> | SupplierPayment), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, ReverseRequest>('*/purchasing/payments/:id/reverse', async (info: Parameters<HttpResponseResolver<{ id: string }, ReverseRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getReverseSupplierPaymentResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeletePriceLineMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/purchasing/price-lines/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getUpdatePriceLineMockHandler = (overrideResponse?: SupplierPriceLine | ((info: Parameters<HttpResponseResolver<{ id: string }, UpdatePriceLineRequest>>[0]) => Promise<SupplierPriceLine> | SupplierPriceLine), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, UpdatePriceLineRequest>('*/purchasing/price-lines/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, UpdatePriceLineRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdatePriceLineResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteSupplierMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/purchasing/suppliers/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getUpdateSupplierMockHandler = (overrideResponse?: Supplier | ((info: Parameters<HttpResponseResolver<{ id: string }, UpdateSupplierRequest>>[0]) => Promise<Supplier> | Supplier), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, UpdateSupplierRequest>('*/purchasing/suppliers/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, UpdateSupplierRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdateSupplierResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetSupplierStatementMockHandler = (overrideResponse?: SupplierStatement | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<SupplierStatement> | SupplierStatement), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/purchasing/suppliers/:id/statement', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetSupplierStatementResponseMock(),
      { status: 200
      })
  }, options)
}

export const getSetPushTokenMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<PathParams, RegisterPushDevice>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.put<PathParams, RegisterPushDevice>('*/push/token', async (info: Parameters<HttpResponseResolver<PathParams, RegisterPushDevice>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getDeletePushTokenMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<PathParams, UnregisterPushDevice>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<PathParams, UnregisterPushDevice>('*/push/token', async (info: Parameters<HttpResponseResolver<PathParams, UnregisterPushDevice>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getListMarketingLinksMockHandler = (overrideResponse?: MarketingLink[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<MarketingLink[]> | MarketingLink[]), options?: RequestHandlerOptions) => {
  return http.get('*/qr/links', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListMarketingLinksResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateMarketingLinkMockHandler = (overrideResponse?: QrResponse | ((info: Parameters<HttpResponseResolver<PathParams, CreateMarketingLinkRequest>>[0]) => Promise<QrResponse> | QrResponse), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateMarketingLinkRequest>('*/qr/links', async (info: Parameters<HttpResponseResolver<PathParams, CreateMarketingLinkRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateMarketingLinkResponseMock(),
      { status: 201
      })
  }, options)
}

export const getStreamMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.get('*/realtime/stream', async (info: Parameters<HttpResponseResolver>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getListBasesMockHandler = (overrideResponse?: RecipeBaseOut[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<RecipeBaseOut[]> | RecipeBaseOut[]), options?: RequestHandlerOptions) => {
  return http.get('*/recipe-bases', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListBasesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateBaseMockHandler = (overrideResponse?: RecipeBaseOut | ((info: Parameters<HttpResponseResolver<PathParams, CreateRecipeBaseRequest>>[0]) => Promise<RecipeBaseOut> | RecipeBaseOut), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateRecipeBaseRequest>('*/recipe-bases', async (info: Parameters<HttpResponseResolver<PathParams, CreateRecipeBaseRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateBaseResponseMock(),
      { status: 201
      })
  }, options)
}

export const getGetBaseMockHandler = (overrideResponse?: RecipeBaseOut | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<RecipeBaseOut> | RecipeBaseOut), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/recipe-bases/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetBaseResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteBaseMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/recipe-bases/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getPatchBaseMockHandler = (overrideResponse?: RecipeBaseSaveResult | ((info: Parameters<HttpResponseResolver<{ id: string }, PatchRecipeBaseRequest>>[0]) => Promise<RecipeBaseSaveResult> | RecipeBaseSaveResult), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, PatchRecipeBaseRequest>('*/recipe-bases/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, PatchRecipeBaseRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPatchBaseResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutBaseLinesMockHandler = (overrideResponse?: RecipeBaseSaveResult | ((info: Parameters<HttpResponseResolver<{ id: string }, PutRecipeBaseLinesRequest>>[0]) => Promise<RecipeBaseSaveResult> | RecipeBaseSaveResult), options?: RequestHandlerOptions) => {
  return http.put<{ id: string }, PutRecipeBaseLinesRequest>('*/recipe-bases/:id/lines', async (info: Parameters<HttpResponseResolver<{ id: string }, PutRecipeBaseLinesRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutBaseLinesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetBaseUsageMockHandler = (overrideResponse?: RecipeBaseUsage | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<RecipeBaseUsage> | RecipeBaseUsage), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/recipe-bases/:id/usage', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetBaseUsageResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListAddonIngredientsMockHandler = (overrideResponse?: AddonIngredient[] | ((info: Parameters<HttpResponseResolver<{ addonItemId: string }>>[0]) => Promise<AddonIngredient[]> | AddonIngredient[]), options?: RequestHandlerOptions) => {
  return http.get<{ addonItemId: string }>('*/recipes/addons/:addonItemId', async (info: Parameters<HttpResponseResolver<{ addonItemId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListAddonIngredientsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUpsertAddonIngredientMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver<{ addonItemId: string }, UpsertAddonIngredientRequest>>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.post<{ addonItemId: string }, UpsertAddonIngredientRequest>('*/recipes/addons/:addonItemId', async (info: Parameters<HttpResponseResolver<{ addonItemId: string }, UpsertAddonIngredientRequest>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getDeleteAddonIngredientMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver<{ addonItemId: string }>>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.delete<{ addonItemId: string }>('*/recipes/addons/:addonItemId', async (info: Parameters<HttpResponseResolver<{ addonItemId: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getGetRecipeBookMockHandler = (overrideResponse?: RecipeBook | ((info: Parameters<HttpResponseResolver>[0]) => Promise<RecipeBook> | RecipeBook), options?: RequestHandlerOptions) => {
  return http.get('*/recipes/book', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetRecipeBookResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListDrinkRecipesMockHandler = (overrideResponse?: DrinkRecipe[] | ((info: Parameters<HttpResponseResolver<{ menuItemId: string }>>[0]) => Promise<DrinkRecipe[]> | DrinkRecipe[]), options?: RequestHandlerOptions) => {
  return http.get<{ menuItemId: string }>('*/recipes/drinks/:menuItemId', async (info: Parameters<HttpResponseResolver<{ menuItemId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListDrinkRecipesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUpsertDrinkRecipeMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver<{ menuItemId: string }, UpsertDrinkRecipeRequest>>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.post<{ menuItemId: string }, UpsertDrinkRecipeRequest>('*/recipes/drinks/:menuItemId', async (info: Parameters<HttpResponseResolver<{ menuItemId: string }, UpsertDrinkRecipeRequest>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getDeleteDrinkRecipeMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver<{ menuItemId: string; size: string }>>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.delete<{ menuItemId: string; size: string }>('*/recipes/drinks/:menuItemId/:size', async (info: Parameters<HttpResponseResolver<{ menuItemId: string; size: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getListStepPresetsMockHandler = (overrideResponse?: RecipeStepPreset[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<RecipeStepPreset[]> | RecipeStepPreset[]), options?: RequestHandlerOptions) => {
  return http.get('*/recipes/step-presets', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListStepPresetsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListRecipeStepsMockHandler = (overrideResponse?: RecipeStep[] | ((info: Parameters<HttpResponseResolver<{ menuItemId: string }>>[0]) => Promise<RecipeStep[]> | RecipeStep[]), options?: RequestHandlerOptions) => {
  return http.get<{ menuItemId: string }>('*/recipes/steps/:menuItemId', async (info: Parameters<HttpResponseResolver<{ menuItemId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListRecipeStepsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutRecipeStepsMockHandler = (overrideResponse?: RecipeStep[] | ((info: Parameters<HttpResponseResolver<{ menuItemId: string }, PutRecipeStepsRequest>>[0]) => Promise<RecipeStep[]> | RecipeStep[]), options?: RequestHandlerOptions) => {
  return http.put<{ menuItemId: string }, PutRecipeStepsRequest>('*/recipes/steps/:menuItemId', async (info: Parameters<HttpResponseResolver<{ menuItemId: string }, PutRecipeStepsRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutRecipeStepsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateRefundMockHandler = (overrideResponse?: RefundIssued | ((info: Parameters<HttpResponseResolver<PathParams, CreateRefundRequest>>[0]) => Promise<RefundIssued> | RefundIssued), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateRefundRequest>('*/refunds', async (info: Parameters<HttpResponseResolver<PathParams, CreateRefundRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateRefundResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListOrderRefundsMockHandler = (overrideResponse?: OrderRefunds | ((info: Parameters<HttpResponseResolver<{ orderId: string }>>[0]) => Promise<OrderRefunds> | OrderRefunds), options?: RequestHandlerOptions) => {
  return http.get<{ orderId: string }>('*/refunds/order/:orderId', async (info: Parameters<HttpResponseResolver<{ orderId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListOrderRefundsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetRefundMockHandler = (overrideResponse?: RefundFull | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<RefundFull> | RefundFull), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/refunds/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetRefundResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBranchAddonSalesMockHandler = (overrideResponse?: AddonSalesRow[] | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<AddonSalesRow[]> | AddonSalesRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/reports/branches/:branchId/addons', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBranchAddonSalesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBranchChannelBreakdownMockHandler = (overrideResponse?: ChannelBreakdownRow[] | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<ChannelBreakdownRow[]> | ChannelBreakdownRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/reports/branches/:branchId/channel-breakdown', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBranchChannelBreakdownResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBranchConsumptionMockHandler = (overrideResponse?: ConsumptionRow[] | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<ConsumptionRow[]> | ConsumptionRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/reports/branches/:branchId/consumption', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBranchConsumptionResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBranchDeliverySalesMockHandler = (overrideResponse?: DeliverySalesReport | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<DeliverySalesReport> | DeliverySalesReport), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/reports/branches/:branchId/delivery-sales', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBranchDeliverySalesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBranchInventoryValuationMockHandler = (overrideResponse?: InventoryValuationReport | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<InventoryValuationReport> | InventoryValuationReport), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/reports/branches/:branchId/inventory-valuation', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBranchInventoryValuationResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBranchCombinedItemSalesMockHandler = (overrideResponse?: CombinedItemSalesRow[] | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<CombinedItemSalesRow[]> | CombinedItemSalesRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/reports/branches/:branchId/items-combined', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBranchCombinedItemSalesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBranchLowStockMockHandler = (overrideResponse?: LowStockRow[] | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<LowStockRow[]> | LowStockRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/reports/branches/:branchId/low-stock', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBranchLowStockResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBranchMaterialCostTrendMockHandler = (overrideResponse?: MaterialCostTrendRow[] | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<MaterialCostTrendRow[]> | MaterialCostTrendRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/reports/branches/:branchId/material-cost-trend', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBranchMaterialCostTrendResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBranchPayoutsMockHandler = (overrideResponse?: PayoutsReport | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<PayoutsReport> | PayoutsReport), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/reports/branches/:branchId/payouts', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBranchPayoutsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBranchPayoutRowsMockHandler = (overrideResponse?: PayoutRow[] | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<PayoutRow[]> | PayoutRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/reports/branches/:branchId/payouts/rows', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBranchPayoutRowsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBranchPoLeadTimeMockHandler = (overrideResponse?: PoLeadTimeReport | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<PoLeadTimeReport> | PoLeadTimeReport), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/reports/branches/:branchId/po-lead-time', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBranchPoLeadTimeResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBranchPosMetricsMockHandler = (overrideResponse?: PosMetricsReport | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<PosMetricsReport> | PosMetricsReport), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/reports/branches/:branchId/pos-metrics', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBranchPosMetricsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBranchSalesMockHandler = (overrideResponse?: BranchSalesReport | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<BranchSalesReport> | BranchSalesReport), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/reports/branches/:branchId/sales', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBranchSalesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBranchSalesPeakDaysMockHandler = (overrideResponse?: PeakDayPoint[] | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<PeakDayPoint[]> | PeakDayPoint[]), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/reports/branches/:branchId/sales/peak-days', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBranchSalesPeakDaysResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBranchSalesPeakHoursMockHandler = (overrideResponse?: PeakHourPoint[] | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<PeakHourPoint[]> | PeakHourPoint[]), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/reports/branches/:branchId/sales/peak-hours', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBranchSalesPeakHoursResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBranchSalesTimeseriesMockHandler = (overrideResponse?: TimeseriesPoint[] | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<TimeseriesPoint[]> | TimeseriesPoint[]), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/reports/branches/:branchId/sales/timeseries', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBranchSalesTimeseriesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBranchShrinkageMockHandler = (overrideResponse?: ShrinkageRow[] | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<ShrinkageRow[]> | ShrinkageRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/reports/branches/:branchId/shrinkage', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBranchShrinkageResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBranchStockMockHandler = (overrideResponse?: BranchStockReport | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<BranchStockReport> | BranchStockReport), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/reports/branches/:branchId/stock', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBranchStockResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBranchSupplierSpendMockHandler = (overrideResponse?: SupplierSpendRow[] | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<SupplierSpendRow[]> | SupplierSpendRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/reports/branches/:branchId/supplier-spend', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBranchSupplierSpendResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBranchTellerStatsMockHandler = (overrideResponse?: TellerStats[] | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<TellerStats[]> | TellerStats[]), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/reports/branches/:branchId/tellers', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBranchTellerStatsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBranchTillSessionsMockHandler = (overrideResponse?: TillSessionRow[] | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<TillSessionRow[]> | TillSessionRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/reports/branches/:branchId/tills', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBranchTillSessionsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBranchWaiterStatsMockHandler = (overrideResponse?: WaiterStatsReport | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<WaiterStatsReport> | WaiterStatsReport), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/reports/branches/:branchId/waiters', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBranchWaiterStatsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBranchWasteReportMockHandler = (overrideResponse?: WasteReportRow[] | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<WasteReportRow[]> | WasteReportRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/reports/branches/:branchId/waste-report', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBranchWasteReportResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBundlesReportMockHandler = (overrideResponse?: BundlesReport | ((info: Parameters<HttpResponseResolver>[0]) => Promise<BundlesReport> | BundlesReport), options?: RequestHandlerOptions) => {
  return http.get('*/reports/bundles', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBundlesReportResponseMock(),
      { status: 200
      })
  }, options)
}

export const getComboMixMockHandler = (overrideResponse?: ComboMix | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<ComboMix> | ComboMix), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/reports/bundles/combos/:id/mix', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getComboMixResponseMock(),
      { status: 200
      })
  }, options)
}

export const getOrderFlowSpeedReportMockHandler = (overrideResponse?: FlowSpeedReport | ((info: Parameters<HttpResponseResolver>[0]) => Promise<FlowSpeedReport> | FlowSpeedReport), options?: RequestHandlerOptions) => {
  return http.get('*/reports/order-flow/speed', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getOrderFlowSpeedReportResponseMock(),
      { status: 200
      })
  }, options)
}

export const getAttendanceCorrectionsAuditMockHandler = (overrideResponse?: AuditReport | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<AuditReport> | AuditReport), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/reports/orgs/:orgId/attendance-corrections-audit', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getAttendanceCorrectionsAuditResponseMock(),
      { status: 200
      })
  }, options)
}

export const getOrgBranchComparisonMockHandler = (overrideResponse?: OrgComparisonReport | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<OrgComparisonReport> | OrgComparisonReport), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/reports/orgs/:orgId/comparison', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getOrgBranchComparisonResponseMock(),
      { status: 200
      })
  }, options)
}

export const getOrgConsumptionMockHandler = (overrideResponse?: ConsumptionRow[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<ConsumptionRow[]> | ConsumptionRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/reports/orgs/:orgId/consumption', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getOrgConsumptionResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeductionOverridesAuditMockHandler = (overrideResponse?: AuditReport | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<AuditReport> | AuditReport), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/reports/orgs/:orgId/deduction-overrides-audit', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getDeductionOverridesAuditResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDiscountsAuditMockHandler = (overrideResponse?: AuditReport | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<AuditReport> | AuditReport), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/reports/orgs/:orgId/discounts-audit', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getDiscountsAuditResponseMock(),
      { status: 200
      })
  }, options)
}

export const getOrgInventoryValuationMockHandler = (overrideResponse?: InventoryValuationReport | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<InventoryValuationReport> | InventoryValuationReport), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/reports/orgs/:orgId/inventory-valuation', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getOrgInventoryValuationResponseMock(),
      { status: 200
      })
  }, options)
}

export const getOrgLowStockMockHandler = (overrideResponse?: LowStockRow[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<LowStockRow[]> | LowStockRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/reports/orgs/:orgId/low-stock', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getOrgLowStockResponseMock(),
      { status: 200
      })
  }, options)
}

export const getLoyaltyAdjustmentsAuditMockHandler = (overrideResponse?: AuditReport | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<AuditReport> | AuditReport), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/reports/orgs/:orgId/loyalty-adjustments-audit', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getLoyaltyAdjustmentsAuditResponseMock(),
      { status: 200
      })
  }, options)
}

export const getManualDeductionsAuditMockHandler = (overrideResponse?: AuditReport | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<AuditReport> | AuditReport), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/reports/orgs/:orgId/manual-deductions-audit', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getManualDeductionsAuditResponseMock(),
      { status: 200
      })
  }, options)
}

export const getOrgMaterialCostTrendMockHandler = (overrideResponse?: MaterialCostTrendRow[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<MaterialCostTrendRow[]> | MaterialCostTrendRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/reports/orgs/:orgId/material-cost-trend', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getOrgMaterialCostTrendResponseMock(),
      { status: 200
      })
  }, options)
}

export const getOrgPoLeadTimeMockHandler = (overrideResponse?: PoLeadTimeReport | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<PoLeadTimeReport> | PoLeadTimeReport), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/reports/orgs/:orgId/po-lead-time', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getOrgPoLeadTimeResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPriceOverridesMockHandler = (overrideResponse?: AuditReport | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<AuditReport> | AuditReport), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/reports/orgs/:orgId/price-overrides', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPriceOverridesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getRefundsAuditMockHandler = (overrideResponse?: AuditReport | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<AuditReport> | AuditReport), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/reports/orgs/:orgId/refunds-audit', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getRefundsAuditResponseMock(),
      { status: 200
      })
  }, options)
}

export const getOrgShrinkageMockHandler = (overrideResponse?: ShrinkageRow[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<ShrinkageRow[]> | ShrinkageRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/reports/orgs/:orgId/shrinkage', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getOrgShrinkageResponseMock(),
      { status: 200
      })
  }, options)
}

export const getOrgSupplierSpendMockHandler = (overrideResponse?: SupplierSpendRow[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<SupplierSpendRow[]> | SupplierSpendRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/reports/orgs/:orgId/supplier-spend', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getOrgSupplierSpendResponseMock(),
      { status: 200
      })
  }, options)
}

export const getOrgTaxReportMockHandler = (overrideResponse?: TaxReport | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<TaxReport> | TaxReport), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/reports/orgs/:orgId/tax', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getOrgTaxReportResponseMock(),
      { status: 200
      })
  }, options)
}

export const getVoidsAuditMockHandler = (overrideResponse?: AuditReport | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<AuditReport> | AuditReport), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/reports/orgs/:orgId/voids-audit', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getVoidsAuditResponseMock(),
      { status: 200
      })
  }, options)
}

export const getWaiversAuditMockHandler = (overrideResponse?: AuditReport | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<AuditReport> | AuditReport), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/reports/orgs/:orgId/waivers-audit', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getWaiversAuditResponseMock(),
      { status: 200
      })
  }, options)
}

export const getOrgWasteReportMockHandler = (overrideResponse?: WasteReportRow[] | ((info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => Promise<WasteReportRow[]> | WasteReportRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string }>('*/reports/orgs/:orgId/waste-report', async (info: Parameters<HttpResponseResolver<{ orgId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getOrgWasteReportResponseMock(),
      { status: 200
      })
  }, options)
}

export const getShiftDeductionsMockHandler = (overrideResponse?: DeductionLogRow[] | ((info: Parameters<HttpResponseResolver<{ shiftId: string }>>[0]) => Promise<DeductionLogRow[]> | DeductionLogRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ shiftId: string }>('*/reports/shifts/:shiftId/deductions', async (info: Parameters<HttpResponseResolver<{ shiftId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getShiftDeductionsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getShiftSummaryMockHandler = (overrideResponse?: ShiftSummary | ((info: Parameters<HttpResponseResolver<{ shiftId: string }>>[0]) => Promise<ShiftSummary> | ShiftSummary), options?: RequestHandlerOptions) => {
  return http.get<{ shiftId: string }>('*/reports/shifts/:shiftId/summary', async (info: Parameters<HttpResponseResolver<{ shiftId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getShiftSummaryResponseMock(),
      { status: 200
      })
  }, options)
}

export const getTillDeductionsMockHandler = (overrideResponse?: DeductionLogRow[] | ((info: Parameters<HttpResponseResolver<{ tillId: string }>>[0]) => Promise<DeductionLogRow[]> | DeductionLogRow[]), options?: RequestHandlerOptions) => {
  return http.get<{ tillId: string }>('*/reports/tills/:tillId/deductions', async (info: Parameters<HttpResponseResolver<{ tillId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getTillDeductionsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getTillSummaryMockHandler = (overrideResponse?: ShiftSummary | ((info: Parameters<HttpResponseResolver<{ tillId: string }>>[0]) => Promise<ShiftSummary> | ShiftSummary), options?: RequestHandlerOptions) => {
  return http.get<{ tillId: string }>('*/reports/tills/:tillId/summary', async (info: Parameters<HttpResponseResolver<{ tillId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getTillSummaryResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetSettingsMockHandler = (overrideResponse?: ComboSettings | ((info: Parameters<HttpResponseResolver>[0]) => Promise<ComboSettings> | ComboSettings), options?: RequestHandlerOptions) => {
  return http.get('*/settings/combos', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetSettingsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutSettingsMockHandler = (overrideResponse?: ComboSettings | ((info: Parameters<HttpResponseResolver<PathParams, ComboSettingsWrite>>[0]) => Promise<ComboSettings> | ComboSettings), options?: RequestHandlerOptions) => {
  return http.put<PathParams, ComboSettingsWrite>('*/settings/combos', async (info: Parameters<HttpResponseResolver<PathParams, ComboSettingsWrite>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutSettingsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutBranchChannelsMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ branchId: string }, ChannelOverride>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.put<{ branchId: string }, ChannelOverride>('*/settings/combos/branches/:branchId', async (info: Parameters<HttpResponseResolver<{ branchId: string }, ChannelOverride>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getDeleteBranchChannelsMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ branchId: string }>('*/settings/combos/branches/:branchId', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getListShiftsMockHandler = (overrideResponse?: PaginatedShifts | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<PaginatedShifts> | PaginatedShifts), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/shifts/branches/:branchId', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListShiftsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetCurrentShiftMockHandler = (overrideResponse?: ShiftPreFill | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<ShiftPreFill> | ShiftPreFill), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/shifts/branches/:branchId/current', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetCurrentShiftResponseMock(),
      { status: 200
      })
  }, options)
}

export const getOpenShiftMockHandler = (overrideResponse?: Shift | ((info: Parameters<HttpResponseResolver<{ branchId: string }, OpenShiftRequest>>[0]) => Promise<Shift> | Shift), options?: RequestHandlerOptions) => {
  return http.post<{ branchId: string }, OpenShiftRequest>('*/shifts/branches/:branchId/open', async (info: Parameters<HttpResponseResolver<{ branchId: string }, OpenShiftRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getOpenShiftResponseMock(),
      { status: 201
      })
  }, options)
}

export const getGetShiftMockHandler = (overrideResponse?: Shift | ((info: Parameters<HttpResponseResolver<{ shiftId: string }>>[0]) => Promise<Shift> | Shift), options?: RequestHandlerOptions) => {
  return http.get<{ shiftId: string }>('*/shifts/:shiftId', async (info: Parameters<HttpResponseResolver<{ shiftId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetShiftResponseMock(),
      { status: 200
      })
  }, options)
}

export const getLegacyAddShiftCashMovementMockHandler = (overrideResponse?: CashMovement | ((info: Parameters<HttpResponseResolver<{ shiftId: string }, CashMovementRequest>>[0]) => Promise<CashMovement> | CashMovement), options?: RequestHandlerOptions) => {
  return http.post<{ shiftId: string }, CashMovementRequest>('*/shifts/:shiftId/cash-movements', async (info: Parameters<HttpResponseResolver<{ shiftId: string }, CashMovementRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getLegacyAddShiftCashMovementResponseMock(),
      { status: 201
      })
  }, options)
}

export const getCloseShiftMockHandler = (overrideResponse?: CloseShiftResponse | ((info: Parameters<HttpResponseResolver<{ shiftId: string }, CloseTillRequest>>[0]) => Promise<CloseShiftResponse> | CloseShiftResponse), options?: RequestHandlerOptions) => {
  return http.post<{ shiftId: string }, CloseTillRequest>('*/shifts/:shiftId/close', async (info: Parameters<HttpResponseResolver<{ shiftId: string }, CloseTillRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCloseShiftResponseMock(),
      { status: 200
      })
  }, options)
}

export const getForceCloseShiftMockHandler = (overrideResponse?: Shift | ((info: Parameters<HttpResponseResolver<{ shiftId: string }, ForceCloseRequest>>[0]) => Promise<Shift> | Shift), options?: RequestHandlerOptions) => {
  return http.post<{ shiftId: string }, ForceCloseRequest>('*/shifts/:shiftId/force-close', async (info: Parameters<HttpResponseResolver<{ shiftId: string }, ForceCloseRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getForceCloseShiftResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetShiftReportMockHandler = (overrideResponse?: ShiftReportResponse | ((info: Parameters<HttpResponseResolver<{ shiftId: string }>>[0]) => Promise<ShiftReportResponse> | ShiftReportResponse), options?: RequestHandlerOptions) => {
  return http.get<{ shiftId: string }>('*/shifts/:shiftId/report', async (info: Parameters<HttpResponseResolver<{ shiftId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetShiftReportResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListStaffDrinksMockHandler = (overrideResponse?: StaffDrink[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<StaffDrink[]> | StaffDrink[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff-pool/drinks', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListStaffDrinksResponseMock(),
      { status: 200
      })
  }, options)
}

export const getRecordStaffDrinkMockHandler = (overrideResponse?: StaffDrink | ((info: Parameters<HttpResponseResolver<PathParams, RecordStaffDrinkRequest>>[0]) => Promise<StaffDrink> | StaffDrink), options?: RequestHandlerOptions) => {
  return http.post<PathParams, RecordStaffDrinkRequest>('*/staff-pool/drinks', async (info: Parameters<HttpResponseResolver<PathParams, RecordStaffDrinkRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getRecordStaffDrinkResponseMock(),
      { status: 201
      })
  }, options)
}

export const getSummarizeStaffDrinksMockHandler = (overrideResponse?: StaffDrinksSummary | ((info: Parameters<HttpResponseResolver>[0]) => Promise<StaffDrinksSummary> | StaffDrinksSummary), options?: RequestHandlerOptions) => {
  return http.get('*/staff-pool/drinks/summary', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getSummarizeStaffDrinksResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetStaffPoolSettingsMockHandler = (overrideResponse?: StaffPoolSettings | ((info: Parameters<HttpResponseResolver>[0]) => Promise<StaffPoolSettings> | StaffPoolSettings), options?: RequestHandlerOptions) => {
  return http.get('*/staff-pool/settings', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetStaffPoolSettingsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutStaffPoolSettingsMockHandler = (overrideResponse?: StaffPoolSettings | ((info: Parameters<HttpResponseResolver<PathParams, StaffPoolSettings>>[0]) => Promise<StaffPoolSettings> | StaffPoolSettings), options?: RequestHandlerOptions) => {
  return http.put<PathParams, StaffPoolSettings>('*/staff-pool/settings', async (info: Parameters<HttpResponseResolver<PathParams, StaffPoolSettings>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutStaffPoolSettingsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteStaffPoolSettingsMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete('*/staff-pool/settings', async (info: Parameters<HttpResponseResolver>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getGetStaffPoolTodayMockHandler = (overrideResponse?: StaffPoolToday | ((info: Parameters<HttpResponseResolver>[0]) => Promise<StaffPoolToday> | StaffPoolToday), options?: RequestHandlerOptions) => {
  return http.get('*/staff-pool/today', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetStaffPoolTodayResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListAdjustmentsMockHandler = (overrideResponse?: Adjustment[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<Adjustment[]> | Adjustment[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/adjustments', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListAdjustmentsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateAdjustmentMockHandler = (overrideResponse?: Adjustment | ((info: Parameters<HttpResponseResolver<PathParams, NewAdjustment>>[0]) => Promise<Adjustment> | Adjustment), options?: RequestHandlerOptions) => {
  return http.post<PathParams, NewAdjustment>('*/staff/adjustments', async (info: Parameters<HttpResponseResolver<PathParams, NewAdjustment>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateAdjustmentResponseMock(),
      { status: 201
      })
  }, options)
}

export const getDecideAdjustmentMockHandler = (overrideResponse?: Adjustment | ((info: Parameters<HttpResponseResolver<{ kind: string; id: string }, DecidePay>>[0]) => Promise<Adjustment> | Adjustment), options?: RequestHandlerOptions) => {
  return http.patch<{ kind: string; id: string }, DecidePay>('*/staff/adjustments/:kind/:id/decision', async (info: Parameters<HttpResponseResolver<{ kind: string; id: string }, DecidePay>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getDecideAdjustmentResponseMock(),
      { status: 200
      })
  }, options)
}

export const getStopAdjustmentMockHandler = (overrideResponse?: Adjustment | ((info: Parameters<HttpResponseResolver<{ kind: string; id: string }, StopAdjustment>>[0]) => Promise<Adjustment> | Adjustment), options?: RequestHandlerOptions) => {
  return http.post<{ kind: string; id: string }, StopAdjustment>('*/staff/adjustments/:kind/:id/stop', async (info: Parameters<HttpResponseResolver<{ kind: string; id: string }, StopAdjustment>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getStopAdjustmentResponseMock(),
      { status: 200
      })
  }, options)
}

export const getRecordAdvanceMockHandler = (overrideResponse?: SalaryAdvance | ((info: Parameters<HttpResponseResolver<PathParams, RecordAdvance>>[0]) => Promise<SalaryAdvance> | SalaryAdvance), options?: RequestHandlerOptions) => {
  return http.post<PathParams, RecordAdvance>('*/staff/advances/record', async (info: Parameters<HttpResponseResolver<PathParams, RecordAdvance>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getRecordAdvanceResponseMock(),
      { status: 201
      })
  }, options)
}

export const getReviewAdvanceMockHandler = (overrideResponse?: SalaryAdvance | ((info: Parameters<HttpResponseResolver<{ id: string }, ReviewAdvance>>[0]) => Promise<SalaryAdvance> | SalaryAdvance), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, ReviewAdvance>('*/staff/advances/:id/review', async (info: Parameters<HttpResponseResolver<{ id: string }, ReviewAdvance>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getReviewAdvanceResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListAttendanceMockHandler = (overrideResponse?: AttendanceRecord[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<AttendanceRecord[]> | AttendanceRecord[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/attendance', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListAttendanceResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateManualRecordMockHandler = (overrideResponse?: AttendanceRecord | ((info: Parameters<HttpResponseResolver<PathParams, ManualRecordRequest>>[0]) => Promise<AttendanceRecord> | AttendanceRecord), options?: RequestHandlerOptions) => {
  return http.post<PathParams, ManualRecordRequest>('*/staff/attendance', async (info: Parameters<HttpResponseResolver<PathParams, ManualRecordRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateManualRecordResponseMock(),
      { status: 201
      })
  }, options)
}

export const getPunchForMockHandler = (overrideResponse?: AttendanceRecord | ((info: Parameters<HttpResponseResolver<PathParams, PunchFor>>[0]) => Promise<AttendanceRecord> | AttendanceRecord), options?: RequestHandlerOptions) => {
  return http.post<PathParams, PunchFor>('*/staff/attendance/punch', async (info: Parameters<HttpResponseResolver<PathParams, PunchFor>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPunchForResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetAttendanceSettingsMockHandler = (overrideResponse?: AttendanceSettings | ((info: Parameters<HttpResponseResolver>[0]) => Promise<AttendanceSettings> | AttendanceSettings), options?: RequestHandlerOptions) => {
  return http.get('*/staff/attendance/settings', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetAttendanceSettingsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutAttendanceSettingsMockHandler = (overrideResponse?: AttendanceSettings | ((info: Parameters<HttpResponseResolver<PathParams, PutAttendanceSettingsRequest>>[0]) => Promise<AttendanceSettings> | AttendanceSettings), options?: RequestHandlerOptions) => {
  return http.put<PathParams, PutAttendanceSettingsRequest>('*/staff/attendance/settings', async (info: Parameters<HttpResponseResolver<PathParams, PutAttendanceSettingsRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutAttendanceSettingsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListBranchRulesMockHandler = (overrideResponse?: BranchRules[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<BranchRules[]> | BranchRules[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/attendance/settings/branches', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListBranchRulesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteBranchRulesMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ branchId: string }>('*/staff/attendance/settings/branches/:branchId', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getAttendanceSummaryMockHandler = (overrideResponse?: AttendanceSummary[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<AttendanceSummary[]> | AttendanceSummary[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/attendance/summary', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getAttendanceSummaryResponseMock(),
      { status: 200
      })
  }, options)
}

export const getTillPunchMockHandler = (overrideResponse?: TillPunchResult | ((info: Parameters<HttpResponseResolver<PathParams, TillPunch>>[0]) => Promise<TillPunchResult> | TillPunchResult), options?: RequestHandlerOptions) => {
  return http.post<PathParams, TillPunch>('*/staff/attendance/till-punch', async (info: Parameters<HttpResponseResolver<PathParams, TillPunch>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getTillPunchResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteRecordMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/staff/attendance/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getCorrectRecordMockHandler = (overrideResponse?: AttendanceRecord | ((info: Parameters<HttpResponseResolver<{ id: string }, CorrectRecordRequest>>[0]) => Promise<AttendanceRecord> | AttendanceRecord), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, CorrectRecordRequest>('*/staff/attendance/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, CorrectRecordRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCorrectRecordResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDecideCoverMockHandler = (overrideResponse?: AttendanceRecord | ((info: Parameters<HttpResponseResolver<{ id: string }, Decide>>[0]) => Promise<AttendanceRecord> | AttendanceRecord), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, Decide>('*/staff/attendance/:id/cover', async (info: Parameters<HttpResponseResolver<{ id: string }, Decide>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getDecideCoverResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDecideOvertimeMockHandler = (overrideResponse?: AttendanceRecord | ((info: Parameters<HttpResponseResolver<{ id: string }, Decide>>[0]) => Promise<AttendanceRecord> | AttendanceRecord), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, Decide>('*/staff/attendance/:id/overtime', async (info: Parameters<HttpResponseResolver<{ id: string }, Decide>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getDecideOvertimeResponseMock(),
      { status: 200
      })
  }, options)
}

export const getBranchPeopleMockHandler = (overrideResponse?: BranchPerson[] | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<BranchPerson[]> | BranchPerson[]), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/staff/branches/:branchId/people', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getBranchPeopleResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListDepartmentsMockHandler = (overrideResponse?: Department[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<Department[]> | Department[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/departments', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListDepartmentsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateDepartmentMockHandler = (overrideResponse?: Department | ((info: Parameters<HttpResponseResolver<PathParams, UpsertDepartmentRequest>>[0]) => Promise<Department> | Department), options?: RequestHandlerOptions) => {
  return http.post<PathParams, UpsertDepartmentRequest>('*/staff/departments', async (info: Parameters<HttpResponseResolver<PathParams, UpsertDepartmentRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateDepartmentResponseMock(),
      { status: 201
      })
  }, options)
}

export const getDeleteDepartmentMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/staff/departments/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getUpdateDepartmentMockHandler = (overrideResponse?: Department | ((info: Parameters<HttpResponseResolver<{ id: string }, UpsertDepartmentRequest>>[0]) => Promise<Department> | Department), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, UpsertDepartmentRequest>('*/staff/departments/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, UpsertDepartmentRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdateDepartmentResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDisciplineReportMockHandler = (overrideResponse?: DisciplineReport | ((info: Parameters<HttpResponseResolver>[0]) => Promise<DisciplineReport> | DisciplineReport), options?: RequestHandlerOptions) => {
  return http.get('*/staff/discipline-report', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getDisciplineReportResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteDocumentMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/staff/documents/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getListEmployeesMockHandler = (overrideResponse?: Employee[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<Employee[]> | Employee[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/employees', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListEmployeesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateEmployeeMockHandler = (overrideResponse?: Employee | ((info: Parameters<HttpResponseResolver<PathParams, CreateEmployeeRequest>>[0]) => Promise<Employee> | Employee), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateEmployeeRequest>('*/staff/employees', async (info: Parameters<HttpResponseResolver<PathParams, CreateEmployeeRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateEmployeeResponseMock(),
      { status: 201
      })
  }, options)
}

export const getLinkableUsersMockHandler = (overrideResponse?: LinkableUser[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<LinkableUser[]> | LinkableUser[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/employees/linkable', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getLinkableUsersResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetEmployeeMockHandler = (overrideResponse?: Employee | ((info: Parameters<HttpResponseResolver<{ employeeId: string }>>[0]) => Promise<Employee> | Employee), options?: RequestHandlerOptions) => {
  return http.get<{ employeeId: string }>('*/staff/employees/:employeeId', async (info: Parameters<HttpResponseResolver<{ employeeId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetEmployeeResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutEmployeeMockHandler = (overrideResponse?: Employee | ((info: Parameters<HttpResponseResolver<{ employeeId: string }, PutEmployeeRequest>>[0]) => Promise<Employee> | Employee), options?: RequestHandlerOptions) => {
  return http.put<{ employeeId: string }, PutEmployeeRequest>('*/staff/employees/:employeeId', async (info: Parameters<HttpResponseResolver<{ employeeId: string }, PutEmployeeRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutEmployeeResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteEmployeeMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ employeeId: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ employeeId: string }>('*/staff/employees/:employeeId', async (info: Parameters<HttpResponseResolver<{ employeeId: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getRevokeDeviceMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ employeeId: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ employeeId: string }>('*/staff/employees/:employeeId/device', async (info: Parameters<HttpResponseResolver<{ employeeId: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getListDocumentsMockHandler = (overrideResponse?: StaffDocument[] | ((info: Parameters<HttpResponseResolver<{ employeeId: string }>>[0]) => Promise<StaffDocument[]> | StaffDocument[]), options?: RequestHandlerOptions) => {
  return http.get<{ employeeId: string }>('*/staff/employees/:employeeId/documents', async (info: Parameters<HttpResponseResolver<{ employeeId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListDocumentsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateDocumentMockHandler = (overrideResponse?: StaffDocument | ((info: Parameters<HttpResponseResolver<{ employeeId: string }, CreateDocumentRequest>>[0]) => Promise<StaffDocument> | StaffDocument), options?: RequestHandlerOptions) => {
  return http.post<{ employeeId: string }, CreateDocumentRequest>('*/staff/employees/:employeeId/documents', async (info: Parameters<HttpResponseResolver<{ employeeId: string }, CreateDocumentRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateDocumentResponseMock(),
      { status: 201
      })
  }, options)
}

export const getPutEmployeePreferencesMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }, Preferences>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.put<{ id: string }, Preferences>('*/staff/employees/:id/preferences', async (info: Parameters<HttpResponseResolver<{ id: string }, Preferences>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getPreferenceLogMockHandler = (overrideResponse?: PreferenceChange[] | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<PreferenceChange[]> | PreferenceChange[]), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/staff/employees/:id/preferences/log', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPreferenceLogResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListExpenseAdvancesMockHandler = (overrideResponse?: ExpenseAdvance[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<ExpenseAdvance[]> | ExpenseAdvance[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/expense-advances', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListExpenseAdvancesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getLogExpenseAdvanceMockHandler = (overrideResponse?: ExpenseAdvance | ((info: Parameters<HttpResponseResolver<PathParams, NewExpenseAdvance>>[0]) => Promise<ExpenseAdvance> | ExpenseAdvance), options?: RequestHandlerOptions) => {
  return http.post<PathParams, NewExpenseAdvance>('*/staff/expense-advances', async (info: Parameters<HttpResponseResolver<PathParams, NewExpenseAdvance>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getLogExpenseAdvanceResponseMock(),
      { status: 201
      })
  }, options)
}

export const getClearExpenseAdvanceMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/staff/expense-advances/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getReassignExpenseAdvanceMockHandler = (overrideResponse?: ExpenseAdvance | ((info: Parameters<HttpResponseResolver<{ id: string }, ReassignExpenseAdvance>>[0]) => Promise<ExpenseAdvance> | ExpenseAdvance), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, ReassignExpenseAdvance>('*/staff/expense-advances/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, ReassignExpenseAdvance>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getReassignExpenseAdvanceResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListAttendanceFlagsMockHandler = (overrideResponse?: AttendanceFlag[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<AttendanceFlag[]> | AttendanceFlag[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/flags', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListAttendanceFlagsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getResolveFlagMockHandler = (overrideResponse?: AttendanceFlag | ((info: Parameters<HttpResponseResolver<{ id: string }, ResolveFlag>>[0]) => Promise<AttendanceFlag> | AttendanceFlag), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, ResolveFlag>('*/staff/flags/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, ResolveFlag>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getResolveFlagResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDecideHolidayMockHandler = (overrideResponse?: HolidayView | ((info: Parameters<HttpResponseResolver<{ date: string }, HolidayDecision>>[0]) => Promise<HolidayView> | HolidayView), options?: RequestHandlerOptions) => {
  return http.put<{ date: string }, HolidayDecision>('*/staff/holidays/:date', async (info: Parameters<HttpResponseResolver<{ date: string }, HolidayDecision>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getDecideHolidayResponseMock(),
      { status: 200
      })
  }, options)
}

export const getMyAdjustmentsMockHandler = (overrideResponse?: Adjustment[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<Adjustment[]> | Adjustment[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/me/adjustments', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getMyAdjustmentsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getMyAdvancesMockHandler = (overrideResponse?: SalaryAdvance[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<SalaryAdvance[]> | SalaryAdvance[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/me/advances', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getMyAdvancesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateMyAdvanceMockHandler = (overrideResponse?: SalaryAdvance | ((info: Parameters<HttpResponseResolver<PathParams, CreateAdvanceRequest>>[0]) => Promise<SalaryAdvance> | SalaryAdvance), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateAdvanceRequest>('*/staff/me/advances', async (info: Parameters<HttpResponseResolver<PathParams, CreateAdvanceRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateMyAdvanceResponseMock(),
      { status: 201
      })
  }, options)
}

export const getMyAttendanceMockHandler = (overrideResponse?: AttendanceRecord[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<AttendanceRecord[]> | AttendanceRecord[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/me/attendance', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getMyAttendanceResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCheckInMockHandler = (overrideResponse?: AttendanceRecord | ((info: Parameters<HttpResponseResolver<PathParams, CheckInRequest>>[0]) => Promise<AttendanceRecord> | AttendanceRecord), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CheckInRequest>('*/staff/me/check-in', async (info: Parameters<HttpResponseResolver<PathParams, CheckInRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCheckInResponseMock(),
      { status: 201
      })
  }, options)
}

export const getCheckOutMockHandler = (overrideResponse?: AttendanceRecord | ((info: Parameters<HttpResponseResolver<PathParams, CheckOutRequest>>[0]) => Promise<AttendanceRecord> | AttendanceRecord), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CheckOutRequest>('*/staff/me/check-out', async (info: Parameters<HttpResponseResolver<PathParams, CheckOutRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCheckOutResponseMock(),
      { status: 200
      })
  }, options)
}

export const getMyContextMockHandler = (overrideResponse?: StaffContext | ((info: Parameters<HttpResponseResolver>[0]) => Promise<StaffContext> | StaffContext), options?: RequestHandlerOptions) => {
  return http.get('*/staff/me/context', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getMyContextResponseMock(),
      { status: 200
      })
  }, options)
}

export const getOpenCoverMockHandler = (overrideResponse?: AttendanceRecord | ((info: Parameters<HttpResponseResolver<PathParams, OpenCover>>[0]) => Promise<AttendanceRecord> | AttendanceRecord), options?: RequestHandlerOptions) => {
  return http.post<PathParams, OpenCover>('*/staff/me/cover', async (info: Parameters<HttpResponseResolver<PathParams, OpenCover>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getOpenCoverResponseMock(),
      { status: 201
      })
  }, options)
}

export const getMyCoverableMockHandler = (overrideResponse?: CoverableShift[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<CoverableShift[]> | CoverableShift[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/me/coverable', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getMyCoverableResponseMock(),
      { status: 200
      })
  }, options)
}

export const getMyExpenseAdvancesMockHandler = (overrideResponse?: ExpenseAdvance[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<ExpenseAdvance[]> | ExpenseAdvance[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/me/expense-advances', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getMyExpenseAdvancesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getMyLeaveBalancesMockHandler = (overrideResponse?: LeaveBalance[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<LeaveBalance[]> | LeaveBalance[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/me/leave-balances', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getMyLeaveBalancesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getMyNotificationsMockHandler = (overrideResponse?: StaffNotification[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<StaffNotification[]> | StaffNotification[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/me/notifications', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getMyNotificationsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getReadNotificationsMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<PathParams, ReadNotifications>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.post<PathParams, ReadNotifications>('*/staff/me/notifications/read', async (info: Parameters<HttpResponseResolver<PathParams, ReadNotifications>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getMyEstimateMockHandler = (overrideResponse?: PayEstimate | ((info: Parameters<HttpResponseResolver>[0]) => Promise<PayEstimate> | PayEstimate), options?: RequestHandlerOptions) => {
  return http.get('*/staff/me/pay/estimate', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getMyEstimateResponseMock(),
      { status: 200
      })
  }, options)
}

export const getMyPayslipsMockHandler = (overrideResponse?: Payslip[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<Payslip[]> | Payslip[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/me/payslips', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getMyPayslipsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPingMockHandler = (overrideResponse?: PingResult | ((info: Parameters<HttpResponseResolver<PathParams, PingRequest>>[0]) => Promise<PingResult> | PingResult), options?: RequestHandlerOptions) => {
  return http.post<PathParams, PingRequest>('*/staff/me/pings', async (info: Parameters<HttpResponseResolver<PathParams, PingRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPingResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutPreferencesMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<PathParams, Preferences>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.put<PathParams, Preferences>('*/staff/me/preferences', async (info: Parameters<HttpResponseResolver<PathParams, Preferences>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getAcceptStaffPrivacyMockHandler = (overrideResponse?: PrivacyAccepted | ((info: Parameters<HttpResponseResolver>[0]) => Promise<PrivacyAccepted> | PrivacyAccepted), options?: RequestHandlerOptions) => {
  return http.post('*/staff/me/privacy', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getAcceptStaffPrivacyResponseMock(),
      { status: 200
      })
  }, options)
}

export const getSetStaffPushTokenMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<PathParams, PushToken>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.put<PathParams, PushToken>('*/staff/me/push-token', async (info: Parameters<HttpResponseResolver<PathParams, PushToken>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getMyRequestsMockHandler = (overrideResponse?: StaffRequest[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<StaffRequest[]> | StaffRequest[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/me/requests', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getMyRequestsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateMyRequestMockHandler = (overrideResponse?: StaffRequest | ((info: Parameters<HttpResponseResolver<PathParams, CreateStaffRequest>>[0]) => Promise<StaffRequest> | StaffRequest), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateStaffRequest>('*/staff/me/requests', async (info: Parameters<HttpResponseResolver<PathParams, CreateStaffRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateMyRequestResponseMock(),
      { status: 201
      })
  }, options)
}

export const getMyRosterMockHandler = (overrideResponse?: MyRosterView | ((info: Parameters<HttpResponseResolver>[0]) => Promise<MyRosterView> | MyRosterView), options?: RequestHandlerOptions) => {
  return http.get('*/staff/me/roster', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getMyRosterResponseMock(),
      { status: 200
      })
  }, options)
}

export const getMyScheduleMockHandler = (overrideResponse?: ScheduledDay[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<ScheduledDay[]> | ScheduledDay[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/me/schedule', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getMyScheduleResponseMock(),
      { status: 200
      })
  }, options)
}

export const getStaffSignOutMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.post('*/staff/me/sign-out', async (info: Parameters<HttpResponseResolver>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getAskSwapMockHandler = (overrideResponse?: Swap | ((info: Parameters<HttpResponseResolver<PathParams, AskSwap>>[0]) => Promise<Swap> | Swap), options?: RequestHandlerOptions) => {
  return http.post<PathParams, AskSwap>('*/staff/me/swaps', async (info: Parameters<HttpResponseResolver<PathParams, AskSwap>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getAskSwapResponseMock(),
      { status: 201
      })
  }, options)
}

export const getAnswerSwapMockHandler = (overrideResponse?: Swap | ((info: Parameters<HttpResponseResolver<{ id: string }, DecideRoster>>[0]) => Promise<Swap> | Swap), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, DecideRoster>('*/staff/me/swaps/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, DecideRoster>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getAnswerSwapResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCancelSwapMockHandler = (overrideResponse?: Swap | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<Swap> | Swap), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }>('*/staff/me/swaps/:id/cancel', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCancelSwapResponseMock(),
      { status: 200
      })
  }, options)
}

export const getMyTodayMockHandler = (overrideResponse?: MyAttendanceToday | ((info: Parameters<HttpResponseResolver>[0]) => Promise<MyAttendanceToday> | MyAttendanceToday), options?: RequestHandlerOptions) => {
  return http.get('*/staff/me/today', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getMyTodayResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListOpenShiftsMockHandler = (overrideResponse?: OpenShift[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<OpenShift[]> | OpenShift[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/open-shifts', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListOpenShiftsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPostOpenShiftMockHandler = (overrideResponse?: OpenShift | ((info: Parameters<HttpResponseResolver<PathParams, PostOpenShift>>[0]) => Promise<OpenShift> | OpenShift), options?: RequestHandlerOptions) => {
  return http.post<PathParams, PostOpenShift>('*/staff/open-shifts', async (info: Parameters<HttpResponseResolver<PathParams, PostOpenShift>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPostOpenShiftResponseMock(),
      { status: 201
      })
  }, options)
}

export const getCancelOpenShiftMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }>('*/staff/open-shifts/:id/cancel', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getClaimOpenShiftMockHandler = (overrideResponse?: OpenShift | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<OpenShift> | OpenShift), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }>('*/staff/open-shifts/:id/claim', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getClaimOpenShiftResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDecideClaimMockHandler = (overrideResponse?: ClaimDecision | ((info: Parameters<HttpResponseResolver<{ id: string }, DecideRoster>>[0]) => Promise<ClaimDecision> | ClaimDecision), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, DecideRoster>('*/staff/open-shifts/:id/decision', async (info: Parameters<HttpResponseResolver<{ id: string }, DecideRoster>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getDecideClaimResponseMock(),
      { status: 200
      })
  }, options)
}

export const getWithdrawClaimMockHandler = (overrideResponse?: OpenShift | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<OpenShift> | OpenShift), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }>('*/staff/open-shifts/:id/withdraw', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getWithdrawClaimResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListAdvancesMockHandler = (overrideResponse?: SalaryAdvance[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<SalaryAdvance[]> | SalaryAdvance[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/payroll/advances', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListAdvancesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateAdvanceAdminMockHandler = (overrideResponse?: SalaryAdvance | ((info: Parameters<HttpResponseResolver<PathParams, CreateAdvanceRequest>>[0]) => Promise<SalaryAdvance> | SalaryAdvance), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateAdvanceRequest>('*/staff/payroll/advances', async (info: Parameters<HttpResponseResolver<PathParams, CreateAdvanceRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateAdvanceAdminResponseMock(),
      { status: 201
      })
  }, options)
}

export const getListAuditMockHandler = (overrideResponse?: AuditRow[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<AuditRow[]> | AuditRow[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/payroll/audit', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListAuditResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListBonusesMockHandler = (overrideResponse?: PayrollAdjustment[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<PayrollAdjustment[]> | PayrollAdjustment[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/payroll/bonuses', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListBonusesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteBonusMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/staff/payroll/bonuses/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getCurrentMockHandler = (overrideResponse?: CurrentPayroll | ((info: Parameters<HttpResponseResolver>[0]) => Promise<CurrentPayroll> | CurrentPayroll), options?: RequestHandlerOptions) => {
  return http.get('*/staff/payroll/current', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCurrentResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListDeductionsMockHandler = (overrideResponse?: PayrollAdjustment[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<PayrollAdjustment[]> | PayrollAdjustment[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/payroll/deductions', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListDeductionsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteDeductionMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/staff/payroll/deductions/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getOverrideDeductionMockHandler = (overrideResponse?: PayrollAdjustment | ((info: Parameters<HttpResponseResolver<{ id: string }, OverrideDeductionRequest>>[0]) => Promise<PayrollAdjustment> | PayrollAdjustment), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, OverrideDeductionRequest>('*/staff/payroll/deductions/:id/override', async (info: Parameters<HttpResponseResolver<{ id: string }, OverrideDeductionRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getOverrideDeductionResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUnwaiveDeductionMockHandler = (overrideResponse?: PayrollAdjustment | ((info: Parameters<HttpResponseResolver<{ id: string }, WaiveDeductionRequest>>[0]) => Promise<PayrollAdjustment> | PayrollAdjustment), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, WaiveDeductionRequest>('*/staff/payroll/deductions/:id/unwaive', async (info: Parameters<HttpResponseResolver<{ id: string }, WaiveDeductionRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUnwaiveDeductionResponseMock(),
      { status: 200
      })
  }, options)
}

export const getWaiveDeductionMockHandler = (overrideResponse?: PayrollAdjustment | ((info: Parameters<HttpResponseResolver<{ id: string }, WaiveDeductionRequest>>[0]) => Promise<PayrollAdjustment> | PayrollAdjustment), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, WaiveDeductionRequest>('*/staff/payroll/deductions/:id/waive', async (info: Parameters<HttpResponseResolver<{ id: string }, WaiveDeductionRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getWaiveDeductionResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListPeriodsMockHandler = (overrideResponse?: PayrollPeriod[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<PayrollPeriod[]> | PayrollPeriod[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/payroll/periods', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListPeriodsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreatePeriodMockHandler = (overrideResponse?: PayrollPeriod | ((info: Parameters<HttpResponseResolver<PathParams, CreatePeriodRequest>>[0]) => Promise<PayrollPeriod> | PayrollPeriod), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreatePeriodRequest>('*/staff/payroll/periods', async (info: Parameters<HttpResponseResolver<PathParams, CreatePeriodRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreatePeriodResponseMock(),
      { status: 201
      })
  }, options)
}

export const getDeletePeriodMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/staff/payroll/periods/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getExportPeriodCsvMockHandler = (overrideResponse?: unknown | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<unknown> | unknown), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/staff/payroll/periods/:id/export.csv', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getGeneratePeriodMockHandler = (overrideResponse?: Payslip[] | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<Payslip[]> | Payslip[]), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }>('*/staff/payroll/periods/:id/generate', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGeneratePeriodResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListPayslipsMockHandler = (overrideResponse?: Payslip[] | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<Payslip[]> | Payslip[]), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/staff/payroll/periods/:id/payslips', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListPayslipsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getMarkPaidMockHandler = (overrideResponse?: Payslip | ((info: Parameters<HttpResponseResolver<{ id: string; employeeId: string }, MarkPaid>>[0]) => Promise<Payslip> | Payslip), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string; employeeId: string }, MarkPaid>('*/staff/payroll/periods/:id/payslips/:employeeId/paid', async (info: Parameters<HttpResponseResolver<{ id: string; employeeId: string }, MarkPaid>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getMarkPaidResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPreviewPeriodMockHandler = (overrideResponse?: ComputedPayslip[] | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<ComputedPayslip[]> | ComputedPayslip[]), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/staff/payroll/periods/:id/preview', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPreviewPeriodResponseMock(),
      { status: 200
      })
  }, options)
}

export const getSetPeriodStatusMockHandler = (overrideResponse?: PayrollPeriod | ((info: Parameters<HttpResponseResolver<{ id: string }, PeriodStatusRequest>>[0]) => Promise<PayrollPeriod> | PayrollPeriod), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, PeriodStatusRequest>('*/staff/payroll/periods/:id/status', async (info: Parameters<HttpResponseResolver<{ id: string }, PeriodStatusRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getSetPeriodStatusResponseMock(),
      { status: 200
      })
  }, options)
}

export const getAdvancesMockHandler = (overrideResponse?: AdvancesReport | ((info: Parameters<HttpResponseResolver>[0]) => Promise<AdvancesReport> | AdvancesReport), options?: RequestHandlerOptions) => {
  return http.get('*/staff/reports/advances', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getAdvancesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getLabourVsSalesMockHandler = (overrideResponse?: LabourDay[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<LabourDay[]> | LabourDay[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/reports/labour-vs-sales', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getLabourVsSalesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPayrollHistoryMockHandler = (overrideResponse?: PayrollHistoryRow[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<PayrollHistoryRow[]> | PayrollHistoryRow[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/reports/payroll-history', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPayrollHistoryResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListRequestsMockHandler = (overrideResponse?: StaffRequest[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<StaffRequest[]> | StaffRequest[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/requests', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListRequestsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateRequestAdminMockHandler = (overrideResponse?: StaffRequest | ((info: Parameters<HttpResponseResolver<PathParams, CreateStaffRequest>>[0]) => Promise<StaffRequest> | StaffRequest), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateStaffRequest>('*/staff/requests', async (info: Parameters<HttpResponseResolver<PathParams, CreateStaffRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateRequestAdminResponseMock(),
      { status: 201
      })
  }, options)
}

export const getDecideRequestMockHandler = (overrideResponse?: StaffRequest | ((info: Parameters<HttpResponseResolver<{ id: string }, RequestDecision>>[0]) => Promise<StaffRequest> | StaffRequest), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, RequestDecision>('*/staff/requests/:id/decision', async (info: Parameters<HttpResponseResolver<{ id: string }, RequestDecision>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getDecideRequestResponseMock(),
      { status: 200
      })
  }, options)
}

export const getRosterMockHandler = (overrideResponse?: RosterView | ((info: Parameters<HttpResponseResolver>[0]) => Promise<RosterView> | RosterView), options?: RequestHandlerOptions) => {
  return http.get('*/staff/roster', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getRosterResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetCoverageMockHandler = (overrideResponse?: CoverageView | ((info: Parameters<HttpResponseResolver>[0]) => Promise<CoverageView> | CoverageView), options?: RequestHandlerOptions) => {
  return http.get('*/staff/roster/coverage', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetCoverageResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutCoverageMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<PathParams, PutCoverage>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.put<PathParams, PutCoverage>('*/staff/roster/coverage', async (info: Parameters<HttpResponseResolver<PathParams, PutCoverage>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getFairnessMockHandler = (overrideResponse?: FairnessView | ((info: Parameters<HttpResponseResolver>[0]) => Promise<FairnessView> | FairnessView), options?: RequestHandlerOptions) => {
  return http.get('*/staff/roster/fairness', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getFairnessResponseMock(),
      { status: 200
      })
  }, options)
}

export const getFairnessAuditsMockHandler = (overrideResponse?: FairnessAudit[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<FairnessAudit[]> | FairnessAudit[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/roster/fairness/audits', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getFairnessAuditsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPublishMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<PathParams, PublishWeek>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.post<PathParams, PublishWeek>('*/staff/roster/publish', async (info: Parameters<HttpResponseResolver<PathParams, PublishWeek>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getSuggestionsMockHandler = (overrideResponse?: Suggestion[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<Suggestion[]> | Suggestion[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/roster/suggestions', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getSuggestionsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDecideSuggestionMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<PathParams, DecideSuggestion>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.post<PathParams, DecideSuggestion>('*/staff/roster/suggestions/decide', async (info: Parameters<HttpResponseResolver<PathParams, DecideSuggestion>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getListAssignmentsMockHandler = (overrideResponse?: ScheduleAssignment[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<ScheduleAssignment[]> | ScheduleAssignment[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/schedules', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListAssignmentsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateAssignmentMockHandler = (overrideResponse?: ScheduleAssignment | ((info: Parameters<HttpResponseResolver<PathParams, CreateAssignmentRequest>>[0]) => Promise<ScheduleAssignment> | ScheduleAssignment), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateAssignmentRequest>('*/staff/schedules', async (info: Parameters<HttpResponseResolver<PathParams, CreateAssignmentRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateAssignmentResponseMock(),
      { status: 201
      })
  }, options)
}

export const getGetScheduledDayMockHandler = (overrideResponse?: ResolvedShift[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<ResolvedShift[]> | ResolvedShift[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/schedules/day', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetScheduledDayResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutDayMockHandler = (overrideResponse?: DayView | ((info: Parameters<HttpResponseResolver<PathParams, PutDayRequest>>[0]) => Promise<DayView> | DayView), options?: RequestHandlerOptions) => {
  return http.put<PathParams, PutDayRequest>('*/staff/schedules/days', async (info: Parameters<HttpResponseResolver<PathParams, PutDayRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutDayResponseMock(),
      { status: 200
      })
  }, options)
}

export const getResetDayMockHandler = (overrideResponse?: DayView | ((info: Parameters<HttpResponseResolver>[0]) => Promise<DayView> | DayView), options?: RequestHandlerOptions) => {
  return http.delete('*/staff/schedules/days', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getResetDayResponseMock(),
      { status: 200
      })
  }, options)
}

export const getMoveShiftMockHandler = (overrideResponse?: MoveView | ((info: Parameters<HttpResponseResolver<PathParams, MoveShiftRequest>>[0]) => Promise<MoveView> | MoveView), options?: RequestHandlerOptions) => {
  return http.post<PathParams, MoveShiftRequest>('*/staff/schedules/days/move', async (info: Parameters<HttpResponseResolver<PathParams, MoveShiftRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getMoveShiftResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutTimesMockHandler = (overrideResponse?: DayView | ((info: Parameters<HttpResponseResolver<PathParams, PutTimesRequest>>[0]) => Promise<DayView> | DayView), options?: RequestHandlerOptions) => {
  return http.put<PathParams, PutTimesRequest>('*/staff/schedules/days/times', async (info: Parameters<HttpResponseResolver<PathParams, PutTimesRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutTimesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getPutOverrideMockHandler = (overrideResponse?: ScheduleOverride | ((info: Parameters<HttpResponseResolver<PathParams, PutOverrideRequest>>[0]) => Promise<ScheduleOverride> | ScheduleOverride), options?: RequestHandlerOptions) => {
  return http.put<PathParams, PutOverrideRequest>('*/staff/schedules/overrides', async (info: Parameters<HttpResponseResolver<PathParams, PutOverrideRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPutOverrideResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteOverrideMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/staff/schedules/overrides/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getDeleteAssignmentMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/staff/schedules/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getListSwapsMockHandler = (overrideResponse?: Swap[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<Swap[]> | Swap[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/swaps', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListSwapsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDecideSwapMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }, DecideRoster>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, DecideRoster>('*/staff/swaps/:id/decision', async (info: Parameters<HttpResponseResolver<{ id: string }, DecideRoster>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getTeamPresenceMockHandler = (overrideResponse?: TeamPresence | ((info: Parameters<HttpResponseResolver>[0]) => Promise<TeamPresence> | TeamPresence), options?: RequestHandlerOptions) => {
  return http.get('*/staff/team/presence', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getTeamPresenceResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListWorkShiftsMockHandler = (overrideResponse?: WorkShift[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<WorkShift[]> | WorkShift[]), options?: RequestHandlerOptions) => {
  return http.get('*/staff/work-shifts', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListWorkShiftsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateWorkShiftMockHandler = (overrideResponse?: WorkShift | ((info: Parameters<HttpResponseResolver<PathParams, UpsertWorkShiftRequest>>[0]) => Promise<WorkShift> | WorkShift), options?: RequestHandlerOptions) => {
  return http.post<PathParams, UpsertWorkShiftRequest>('*/staff/work-shifts', async (info: Parameters<HttpResponseResolver<PathParams, UpsertWorkShiftRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateWorkShiftResponseMock(),
      { status: 201
      })
  }, options)
}

export const getDeleteWorkShiftMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/staff/work-shifts/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getUpdateWorkShiftMockHandler = (overrideResponse?: WorkShift | ((info: Parameters<HttpResponseResolver<{ id: string }, UpsertWorkShiftRequest>>[0]) => Promise<WorkShift> | WorkShift), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, UpsertWorkShiftRequest>('*/staff/work-shifts/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, UpsertWorkShiftRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdateWorkShiftResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListStocktakesMockHandler = (overrideResponse?: Stocktake[] | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<Stocktake[]> | Stocktake[]), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/stocktakes/branches/:branchId', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListStocktakesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateStocktakeMockHandler = (overrideResponse?: StocktakeFull | ((info: Parameters<HttpResponseResolver<{ branchId: string }, CreateStocktakeRequest>>[0]) => Promise<StocktakeFull> | StocktakeFull), options?: RequestHandlerOptions) => {
  return http.post<{ branchId: string }, CreateStocktakeRequest>('*/stocktakes/branches/:branchId', async (info: Parameters<HttpResponseResolver<{ branchId: string }, CreateStocktakeRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateStocktakeResponseMock(),
      { status: 201
      })
  }, options)
}

export const getGetStocktakeMockHandler = (overrideResponse?: StocktakeFull | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<StocktakeFull> | StocktakeFull), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/stocktakes/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetStocktakeResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCancelStocktakeMockHandler = (overrideResponse?: Stocktake | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<Stocktake> | Stocktake), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }>('*/stocktakes/:id/cancel', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCancelStocktakeResponseMock(),
      { status: 200
      })
  }, options)
}

export const getFinalizeStocktakeMockHandler = (overrideResponse?: StocktakeFull | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<StocktakeFull> | StocktakeFull), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }>('*/stocktakes/:id/finalize', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getFinalizeStocktakeResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUpsertItemsMockHandler = (overrideResponse?: StocktakeFull | ((info: Parameters<HttpResponseResolver<{ id: string }, UpsertItemsRequest>>[0]) => Promise<StocktakeFull> | StocktakeFull), options?: RequestHandlerOptions) => {
  return http.put<{ id: string }, UpsertItemsRequest>('*/stocktakes/:id/items', async (info: Parameters<HttpResponseResolver<{ id: string }, UpsertItemsRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpsertItemsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getVarianceReportMockHandler = (overrideResponse?: VarianceReport | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<VarianceReport> | VarianceReport), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/stocktakes/:id/variance-report', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getVarianceReportResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetAssetBundleMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ orgId: string; fileName: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.get<{ orgId: string; fileName: string }>('*/sync/asset-bundles/:orgId/:fileName', async (info: Parameters<HttpResponseResolver<{ orgId: string; fileName: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getTopUpMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<PathParams, TopUpRequest>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.post<PathParams, TopUpRequest>('*/sync/assets', async (info: Parameters<HttpResponseResolver<PathParams, TopUpRequest>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 200
      })
  }, options)
}

export const getPullMockHandler = (overrideResponse?: PullResponse | ((info: Parameters<HttpResponseResolver<PathParams, PullRequest>>[0]) => Promise<PullResponse> | PullResponse), options?: RequestHandlerOptions) => {
  return http.post<PathParams, PullRequest>('*/sync/pull', async (info: Parameters<HttpResponseResolver<PathParams, PullRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getPullResponseMock(),
      { status: 200
      })
  }, options)
}

export const getReplayBatchMockHandler = (overrideResponse?: ReplayBatchResponse | ((info: Parameters<HttpResponseResolver<PathParams, ReplayBatchRequest>>[0]) => Promise<ReplayBatchResponse> | ReplayBatchResponse), options?: RequestHandlerOptions) => {
  return http.post<PathParams, ReplayBatchRequest>('*/sync/replay/batch', async (info: Parameters<HttpResponseResolver<PathParams, ReplayBatchRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getReplayBatchResponseMock(),
      { status: 200
      })
  }, options)
}

export const getLegacyListTillEntitiesMockHandler = (overrideResponse?: LegacyTill[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<LegacyTill[]> | LegacyTill[]), options?: RequestHandlerOptions) => {
  return http.get('*/tills', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getLegacyListTillEntitiesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListTillsMockHandler = (overrideResponse?: PaginatedTills | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<PaginatedTills> | PaginatedTills), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/tills/branches/:branchId', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListTillsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetCurrentTillMockHandler = (overrideResponse?: TillPreFill | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<TillPreFill> | TillPreFill), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/tills/branches/:branchId/current', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetCurrentTillResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListOpenTillsMockHandler = (overrideResponse?: Till[] | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<Till[]> | Till[]), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/tills/branches/:branchId/open', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListOpenTillsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getOpenTillMockHandler = (overrideResponse?: Till | ((info: Parameters<HttpResponseResolver<{ branchId: string }, OpenTillRequest>>[0]) => Promise<Till> | Till), options?: RequestHandlerOptions) => {
  return http.post<{ branchId: string }, OpenTillRequest>('*/tills/branches/:branchId/open', async (info: Parameters<HttpResponseResolver<{ branchId: string }, OpenTillRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getOpenTillResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetOpenBillsNoticeMockHandler = (overrideResponse?: OpenBillsNotice | ((info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => Promise<OpenBillsNotice> | OpenBillsNotice), options?: RequestHandlerOptions) => {
  return http.get<{ branchId: string }>('*/tills/branches/:branchId/open-bills-notice', async (info: Parameters<HttpResponseResolver<{ branchId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetOpenBillsNoticeResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetTillMockHandler = (overrideResponse?: Till | ((info: Parameters<HttpResponseResolver<{ tillId: string }>>[0]) => Promise<Till> | Till), options?: RequestHandlerOptions) => {
  return http.get<{ tillId: string }>('*/tills/:tillId', async (info: Parameters<HttpResponseResolver<{ tillId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetTillResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteTillMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ tillId: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ tillId: string }>('*/tills/:tillId', async (info: Parameters<HttpResponseResolver<{ tillId: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getListCashMovementsMockHandler = (overrideResponse?: CashMovement[] | ((info: Parameters<HttpResponseResolver<{ tillId: string }>>[0]) => Promise<CashMovement[]> | CashMovement[]), options?: RequestHandlerOptions) => {
  return http.get<{ tillId: string }>('*/tills/:tillId/cash-movements', async (info: Parameters<HttpResponseResolver<{ tillId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListCashMovementsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getAddCashMovementMockHandler = (overrideResponse?: CashMovement | ((info: Parameters<HttpResponseResolver<{ tillId: string }, CashMovementRequest>>[0]) => Promise<CashMovement> | CashMovement), options?: RequestHandlerOptions) => {
  return http.post<{ tillId: string }, CashMovementRequest>('*/tills/:tillId/cash-movements', async (info: Parameters<HttpResponseResolver<{ tillId: string }, CashMovementRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getAddCashMovementResponseMock(),
      { status: 201
      })
  }, options)
}

export const getCloseTillMockHandler = (overrideResponse?: CloseTillResponse | ((info: Parameters<HttpResponseResolver<{ tillId: string }, CloseTillRequest>>[0]) => Promise<CloseTillResponse> | CloseTillResponse), options?: RequestHandlerOptions) => {
  return http.post<{ tillId: string }, CloseTillRequest>('*/tills/:tillId/close', async (info: Parameters<HttpResponseResolver<{ tillId: string }, CloseTillRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCloseTillResponseMock(),
      { status: 200
      })
  }, options)
}

export const getClosePreviewMockHandler = (overrideResponse?: CloseTillPreview | ((info: Parameters<HttpResponseResolver<{ tillId: string }>>[0]) => Promise<CloseTillPreview> | CloseTillPreview), options?: RequestHandlerOptions) => {
  return http.get<{ tillId: string }>('*/tills/:tillId/close-preview', async (info: Parameters<HttpResponseResolver<{ tillId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getClosePreviewResponseMock(),
      { status: 200
      })
  }, options)
}

export const getForceCloseTillMockHandler = (overrideResponse?: Till | ((info: Parameters<HttpResponseResolver<{ tillId: string }, ForceCloseRequest>>[0]) => Promise<Till> | Till), options?: RequestHandlerOptions) => {
  return http.post<{ tillId: string }, ForceCloseRequest>('*/tills/:tillId/force-close', async (info: Parameters<HttpResponseResolver<{ tillId: string }, ForceCloseRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getForceCloseTillResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListTillRefundsMockHandler = (overrideResponse?: TillRefunds | ((info: Parameters<HttpResponseResolver<{ tillId: string }>>[0]) => Promise<TillRefunds> | TillRefunds), options?: RequestHandlerOptions) => {
  return http.get<{ tillId: string }>('*/tills/:tillId/refunds', async (info: Parameters<HttpResponseResolver<{ tillId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListTillRefundsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetTillReportMockHandler = (overrideResponse?: TillReportResponse | ((info: Parameters<HttpResponseResolver<{ tillId: string }>>[0]) => Promise<TillReportResponse> | TillReportResponse), options?: RequestHandlerOptions) => {
  return http.get<{ tillId: string }>('*/tills/:tillId/report', async (info: Parameters<HttpResponseResolver<{ tillId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetTillReportResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListSpotViewsMockHandler = (overrideResponse?: TillSpotView[] | ((info: Parameters<HttpResponseResolver<{ tillId: string }>>[0]) => Promise<TillSpotView[]> | TillSpotView[]), options?: RequestHandlerOptions) => {
  return http.get<{ tillId: string }>('*/tills/:tillId/spot-views', async (info: Parameters<HttpResponseResolver<{ tillId: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListSpotViewsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateSpotViewMockHandler = (overrideResponse?: TillSpotView | ((info: Parameters<HttpResponseResolver<{ tillId: string }, SpotViewRequest>>[0]) => Promise<TillSpotView> | TillSpotView), options?: RequestHandlerOptions) => {
  return http.post<{ tillId: string }, SpotViewRequest>('*/tills/:tillId/spot-views', async (info: Parameters<HttpResponseResolver<{ tillId: string }, SpotViewRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateSpotViewResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListTimezonesMockHandler = (overrideResponse?: string[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<string[]> | string[]), options?: RequestHandlerOptions) => {
  return http.get('*/timezones', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListTimezonesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUploadCategoryImageMockHandler = (overrideResponse?: UploadResponse | ((info: Parameters<HttpResponseResolver<{ categoryId: string }, UploadImageMultipart>>[0]) => Promise<UploadResponse> | UploadResponse), options?: RequestHandlerOptions) => {
  return http.post<{ categoryId: string }, UploadImageMultipart>('*/uploads/categories/:categoryId', async (info: Parameters<HttpResponseResolver<{ categoryId: string }, UploadImageMultipart>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUploadCategoryImageResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUploadMenuItemImageMockHandler = (overrideResponse?: UploadResponse | ((info: Parameters<HttpResponseResolver<{ menuItemId: string }, UploadImageMultipart>>[0]) => Promise<UploadResponse> | UploadResponse), options?: RequestHandlerOptions) => {
  return http.post<{ menuItemId: string }, UploadImageMultipart>('*/uploads/menu-items/:menuItemId', async (info: Parameters<HttpResponseResolver<{ menuItemId: string }, UploadImageMultipart>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUploadMenuItemImageResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListUsersMockHandler = (overrideResponse?: UserPublic[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<UserPublic[]> | UserPublic[]), options?: RequestHandlerOptions) => {
  return http.get('*/users', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListUsersResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateUserMockHandler = (overrideResponse?: CreateUserResponse | ((info: Parameters<HttpResponseResolver<PathParams, CreateUserRequest>>[0]) => Promise<CreateUserResponse> | CreateUserResponse), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateUserRequest>('*/users', async (info: Parameters<HttpResponseResolver<PathParams, CreateUserRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateUserResponseMock(),
      { status: 201
      })
  }, options)
}

export const getSuggestPinMockHandler = (overrideResponse?: PinSuggestion | ((info: Parameters<HttpResponseResolver>[0]) => Promise<PinSuggestion> | PinSuggestion), options?: RequestHandlerOptions) => {
  return http.get('*/users/pin-suggestion', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getSuggestPinResponseMock(),
      { status: 200
      })
  }, options)
}

export const getGetUserMockHandler = (overrideResponse?: UserPublic | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<UserPublic> | UserPublic), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/users/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getGetUserResponseMock(),
      { status: 200
      })
  }, options)
}

export const getDeleteUserMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string }>('*/users/:id', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getUpdateUserMockHandler = (overrideResponse?: UserPublic | ((info: Parameters<HttpResponseResolver<{ id: string }, UpdateUserRequest>>[0]) => Promise<UserPublic> | UserPublic), options?: RequestHandlerOptions) => {
  return http.patch<{ id: string }, UpdateUserRequest>('*/users/:id', async (info: Parameters<HttpResponseResolver<{ id: string }, UpdateUserRequest>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdateUserResponseMock(),
      { status: 200
      })
  }, options)
}

export const getListUserBranchesMockHandler = (overrideResponse?: UserBranch[] | ((info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => Promise<UserBranch[]> | UserBranch[]), options?: RequestHandlerOptions) => {
  return http.get<{ id: string }>('*/users/:id/branches', async (info: Parameters<HttpResponseResolver<{ id: string }>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getListUserBranchesResponseMock(),
      { status: 200
      })
  }, options)
}

export const getAssignBranchMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string }, AssignBranchRequest>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.post<{ id: string }, AssignBranchRequest>('*/users/:id/branches', async (info: Parameters<HttpResponseResolver<{ id: string }, AssignBranchRequest>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getUnassignBranchMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<{ id: string; branchId: string }>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.delete<{ id: string; branchId: string }>('*/users/:id/branches/:branchId', async (info: Parameters<HttpResponseResolver<{ id: string; branchId: string }>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getWhatsappLogoutMockHandler = (overrideResponse?: WhatsappStatus | ((info: Parameters<HttpResponseResolver>[0]) => Promise<WhatsappStatus> | WhatsappStatus), options?: RequestHandlerOptions) => {
  return http.post('*/whatsapp/logout', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getWhatsappLogoutResponseMock(),
      { status: 200
      })
  }, options)
}

export const getWhatsappPairMockHandler = (overrideResponse?: WhatsappStatus | ((info: Parameters<HttpResponseResolver>[0]) => Promise<WhatsappStatus> | WhatsappStatus), options?: RequestHandlerOptions) => {
  return http.post('*/whatsapp/pair', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getWhatsappPairResponseMock(),
      { status: 200
      })
  }, options)
}

export const getWhatsappPauseMockHandler = (overrideResponse?: WhatsappStatus | ((info: Parameters<HttpResponseResolver<PathParams, PauseInput>>[0]) => Promise<WhatsappStatus> | WhatsappStatus), options?: RequestHandlerOptions) => {
  return http.post<PathParams, PauseInput>('*/whatsapp/pause', async (info: Parameters<HttpResponseResolver<PathParams, PauseInput>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getWhatsappPauseResponseMock(),
      { status: 200
      })
  }, options)
}

export const getWhatsappStatusMockHandler = (overrideResponse?: WhatsappStatus | ((info: Parameters<HttpResponseResolver>[0]) => Promise<WhatsappStatus> | WhatsappStatus), options?: RequestHandlerOptions) => {
  return http.get('*/whatsapp/status', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getWhatsappStatusResponseMock(),
      { status: 200
      })
  }, options)
}
export const getMadarAPIMock = () => [
  getApiRootMockHandler(),
  getMcpServerCardMockHandler(),
  getDeleteAccountMockHandler(),
  getUpdateAccountMockHandler(),
  getGetJournalEntryMockHandler(),
  getDeleteJournalEntryMockHandler(),
  getUpdateJournalEntryMockHandler(),
  getPostJournalEntryMockHandler(),
  getReverseJournalEntryMockHandler(),
  getListAccountsMockHandler(),
  getCreateAccountMockHandler(),
  getListJournalEntriesMockHandler(),
  getCreateJournalEntryMockHandler(),
  getExportGeneralLedgerMockHandler(),
  getExportJournalMockHandler(),
  getGetAccountMappingMockHandler(),
  getPutAccountMappingMockHandler(),
  getRunAccountingPosterMockHandler(),
  getReportBalanceSheetMockHandler(),
  getReportGeneralLedgerMockHandler(),
  getReportProfitLossMockHandler(),
  getReportTrialBalanceMockHandler(),
  getReportVatSummaryMockHandler(),
  getGetAccountingSettingsMockHandler(),
  getPutAccountingSettingsMockHandler(),
  getListUnpostedDocumentsMockHandler(),
  getListAddonItemsMockHandler(),
  getCreateAddonItemMockHandler(),
  getListAddonCatalogMockHandler(),
  getDeleteAddonItemMockHandler(),
  getUpdateAddonItemMockHandler(),
  getListDumpsMockHandler(),
  getListReleasesMockHandler(),
  getRevokeReleaseMockHandler(),
  getListDiagRequestsMockHandler(),
  getOpenRequestMockHandler(),
  getCloseRequestMockHandler(),
  getListTargetsMockHandler(),
  getRevokeOrgSessionsMockHandler(),
  getListSessionsMockHandler(),
  getGetSessionMockHandler(),
  getRevokeSessionMockHandler(),
  getRevokeUserSessionsMockHandler(),
  getChatMockHandler(),
  getChatStreamMockHandler(),
  getListConversationsMockHandler(),
  getGetConversationMockHandler(),
  getDeleteConversationMockHandler(),
  getRenameConversationMockHandler(),
  getGetJobMockHandler(),
  getActivateMockHandler(),
  getAuthApproverMockHandler(),
  getAuthzKeysMockHandler(),
  getDeviceSessionMockHandler(),
  getLoginMockHandler(),
  getMeMockHandler(),
  getGetMyPermissionsMockHandler(),
  getResolveBranchMockHandler(),
  getAdoptMockHandler(),
  getShareMockHandler(),
  getEndMockHandler(),
  getStaffOtpRequestMockHandler(),
  getStaffOtpVerifyMockHandler(),
  getStaffTokenRefreshMockHandler(),
  getExplainMockHandler(),
  getListFlagsMockHandler(),
  getBulkReviewFlagsMockHandler(),
  getReviewFlagMockHandler(),
  getGetMyAuthzMockHandler(),
  getGetPolicyMockHandler(),
  getSetPolicyMockHandler(),
  getListRolesMockHandler(),
  getCreateRoleMockHandler(),
  getDeleteRoleMockHandler(),
  getRenameRoleMockHandler(),
  getSetRoleGrantMockHandler(),
  getUserAccessMockHandler(),
  getSetAssignmentsMockHandler(),
  getSetOverrideMockHandler(),
  getListBookingsMockHandler(),
  getCreateBookingMockHandler(),
  getBookingAvailabilityMockHandler(),
  getGetBookingSettingsMockHandler(),
  getPutBookingSettingsMockHandler(),
  getBookingStatsMockHandler(),
  getGetBookingMockHandler(),
  getUpdateBookingMockHandler(),
  getCancelBookingMockHandler(),
  getCompleteBookingMockHandler(),
  getNoShowBookingMockHandler(),
  getSeatBookingMockHandler(),
  getListBranchAddonOverridesMockHandler(),
  getUpsertBranchAddonOverrideMockHandler(),
  getDeleteBranchAddonOverrideMockHandler(),
  getListBranchDoseStopsMockHandler(),
  getPutBranchDoseStopsMockHandler(),
  getDeleteBranchDoseStopsMockHandler(),
  getListBranchMenuOverridesMockHandler(),
  getUpsertBranchMenuOverrideMockHandler(),
  getDeleteBranchMenuOverrideMockHandler(),
  getGetPlanMockHandler(),
  getSavePlanMockHandler(),
  getListVersionsMockHandler(),
  getListBranchesMockHandler(),
  getCreateBranchMockHandler(),
  getGetBranchMockHandler(),
  getUpdateBranchMockHandler(),
  getDeleteBranchMockHandler(),
  getPatchBranchMockHandler(),
  getBranchBookingQrMockHandler(),
  getBranchLoyaltyQrMockHandler(),
  getBranchQrMockHandler(),
  getListTablesMockHandler(),
  getCreateTableMockHandler(),
  getDeleteTableMockHandler(),
  getTableQrMockHandler(),
  getCatalogSyncMockHandler(),
  getListCategoriesMockHandler(),
  getCreateCategoryMockHandler(),
  getReorderCategoriesMockHandler(),
  getDeleteCategoryMockHandler(),
  getUpdateCategoryMockHandler(),
  getSetCategoryImageMockHandler(),
  getClearCategoryImageMockHandler(),
  getListCategoryImagesMockHandler(),
  getGetCategoryImageArtMockHandler(),
  getListChoiceTemplatesMockHandler(),
  getListChoicesMockHandler(),
  getCreateChoiceMockHandler(),
  getPreviewChoiceMockHandler(),
  getGetChoiceMockHandler(),
  getPutChoiceMockHandler(),
  getDeleteChoiceMockHandler(),
  getListCombinedCategoriesMockHandler(),
  getCreateCombinedCategoryMockHandler(),
  getReorderCombinedCategoriesMockHandler(),
  getDeleteCombinedCategoryMockHandler(),
  getUpdateCombinedCategoryMockHandler(),
  getHideCombinedCategoryMockHandler(),
  getShowCombinedCategoryMockHandler(),
  getListCombosMockHandler(),
  getCreateComboMockHandler(),
  getComboEconomicsMockHandler(),
  getGetComboMockHandler(),
  getUpdateComboMockHandler(),
  getListAddonCostsMockHandler(),
  getListMenuCatalogMockHandler(),
  getListSkuCostsMockHandler(),
  getListCustomersMockHandler(),
  getCreateCustomerMockHandler(),
  getGetCustomerMockHandler(),
  getUpdateCustomerMockHandler(),
  getListCustomerAddressesMockHandler(),
  getListCustomerBookingsMockHandler(),
  getEraseCustomerMockHandler(),
  getMergeCustomerMockHandler(),
  getListDealsMockHandler(),
  getCreateDealMockHandler(),
  getUpdateDealMockHandler(),
  getDeleteDealMockHandler(),
  getPutDealBranchMockHandler(),
  getDeleteDealBranchMockHandler(),
  getListDeliveryOrdersMockHandler(),
  getGetDeliveryOrderMockHandler(),
  getCancelDeliveryOrderMockHandler(),
  getFinalizeDeliveryOrderMockHandler(),
  getSetPrepTimeMockHandler(),
  getDeliveryOrderQrMockHandler(),
  getSetStatusMockHandler(),
  getSetAcceptingMockHandler(),
  getListChannelAddonOverridesMockHandler(),
  getUpsertChannelAddonOverrideMockHandler(),
  getDeleteChannelAddonOverrideMockHandler(),
  getListChannelOverridesMockHandler(),
  getUpsertChannelOverrideMockHandler(),
  getDeleteChannelOverrideMockHandler(),
  getGetBranchSettingsMockHandler(),
  getPutBranchSettingsMockHandler(),
  getListZonesMockHandler(),
  getCreateZoneMockHandler(),
  getDeleteZoneMockHandler(),
  getUpdateZoneMockHandler(),
  getListDevicesMockHandler(),
  getListCodesMockHandler(),
  getCreateCodeMockHandler(),
  getRevokeCodeMockHandler(),
  getListClientVersionsMockHandler(),
  getDeviceSnapshotMockHandler(),
  getMintCredentialMockHandler(),
  getRegisterDeviceMockHandler(),
  getUpdateDeviceMockHandler(),
  getResetCredentialSeenMockHandler(),
  getStartUploadMockHandler(),
  getUploadStatusMockHandler(),
  getPutChunkMockHandler(),
  getCompleteUploadMockHandler(),
  getListDiscountsMockHandler(),
  getCreateDiscountMockHandler(),
  getDeleteDiscountMockHandler(),
  getUpdateDiscountMockHandler(),
  getListDosePresetsMockHandler(),
  getRenderPdfMockHandler(),
  getSaveLayoutMockHandler(),
  getListSectionsMockHandler(),
  getCreateSectionMockHandler(),
  getDeleteSectionMockHandler(),
  getUpdateSectionMockHandler(),
  getListFloorTablesMockHandler(),
  getCreateFloorTableMockHandler(),
  getSwapTablesMockHandler(),
  getDeleteFloorTableMockHandler(),
  getUpdateFloorTableMockHandler(),
  getClearTableMockHandler(),
  getTableHistoryMockHandler(),
  getHoldTableMockHandler(),
  getReleaseTableMockHandler(),
  getListFloorTransfersMockHandler(),
  getCreateFloorTransferMockHandler(),
  getCancelTransferMockHandler(),
  getFulfillTransferMockHandler(),
  getMarginWatchMockHandler(),
  getMenuMarginLedgerMockHandler(),
  getRepricingMockHandler(),
  getListDecisionsMockHandler(),
  getCreateDecisionMockHandler(),
  getGetMarginTargetsMockHandler(),
  getPutMarginTargetMockHandler(),
  getAnalyticsOrdersMockHandler(),
  getListCredentialsMockHandler(),
  getCreateCredentialMockHandler(),
  getRevokeCredentialMockHandler(),
  getRotateCredentialMockHandler(),
  getRegisterReleaseMockHandler(),
  getListMovementsMockHandler(),
  getListBranchStockMockHandler(),
  getSetParLevelsMockHandler(),
  getListTransfersMockHandler(),
  getListWasteMockHandler(),
  getCreateWasteMockHandler(),
  getListCatalogMockHandler(),
  getCreateCatalogItemMockHandler(),
  getDeleteCatalogItemMockHandler(),
  getUpdateCatalogItemMockHandler(),
  getArchiveCatalogItemMockHandler(),
  getUnarchiveCatalogItemMockHandler(),
  getGetCatalogItemUsageMockHandler(),
  getListIngredientCategoriesMockHandler(),
  getCreateIngredientCategoryMockHandler(),
  getDeleteIngredientCategoryMockHandler(),
  getUpdateIngredientCategoryMockHandler(),
  getInTransitMockHandler(),
  getInternalChargesMockHandler(),
  getGetInventorySettingsMockHandler(),
  getUpdateInventorySettingsMockHandler(),
  getListTransferDifferenceReviewsMockHandler(),
  getTransferDifferencesMockHandler(),
  getTransferLocationsMockHandler(),
  getResolveTransferDifferenceMockHandler(),
  getCreateTransferMockHandler(),
  getGetTransferMockHandler(),
  getUpdateTransferMockHandler(),
  getAcceptTransferMockHandler(),
  getCancelStockTransferMockHandler(),
  getCloseTransferMockHandler(),
  getDeclineTransferMockHandler(),
  getDispatchTransferMockHandler(),
  getReceiveTransferMockHandler(),
  getReplenishmentMockHandler(),
  getRecordWasteMockHandler(),
  getSendCartMockHandler(),
  getBumpMockHandler(),
  getUnbumpMockHandler(),
  getFeedMockHandler(),
  getListRoutesMockHandler(),
  getPutCategoryRouteMockHandler(),
  getDeleteCategoryRouteMockHandler(),
  getPutItemRouteMockHandler(),
  getDeleteItemRouteMockHandler(),
  getGetRoutingModeMockHandler(),
  getSetRoutingModeMockHandler(),
  getListStationsMockHandler(),
  getCreateStationMockHandler(),
  getDeleteStationMockHandler(),
  getUpdateStationMockHandler(),
  getLoyaltyAdjustMockHandler(),
  getGetLoyaltyAnalyticsMockHandler(),
  getLoyaltyAwardMockHandler(),
  getGetLoyaltyBehaviorMockHandler(),
  getPreviewLoyaltyBirthdayMessageMockHandler(),
  getListLoyaltyBroadcastsMockHandler(),
  getCreateLoyaltyBroadcastMockHandler(),
  getCountLoyaltyBroadcastAudienceMockHandler(),
  getGetLoyaltyBroadcastMockHandler(),
  getCancelLoyaltyBroadcastMockHandler(),
  getGetLoyaltyCampaignEffectivenessMockHandler(),
  getGetLoyaltyCardDesignMockHandler(),
  getPutLoyaltyCardDesignMockHandler(),
  getPutLoyaltyCardEndorsementMockHandler(),
  getPreviewLoyaltyCardDesignMockHandler(),
  getPublishLoyaltyCardDesignMockHandler(),
  getUnpublishLoyaltyCardDesignMockHandler(),
  getLoyaltyCounterBirthdayGiftMockHandler(),
  getLoyaltyCounterRedeemMockHandler(),
  getLoyaltyCounterStampMockHandler(),
  getGetLoyaltyEarningItemsMockHandler(),
  getPutLoyaltyEarningItemsMockHandler(),
  getGetLoyaltyLiabilityTrendMockHandler(),
  getLoyaltyLookupMockHandler(),
  getListLoyaltyMembersMockHandler(),
  getQueryLoyaltyMembersMockHandler(),
  getGetLoyaltyMemberMockHandler(),
  getDeleteLoyaltyMemberMockHandler(),
  getGetLoyaltyGoogleObjectMockHandler(),
  getRefreshLoyaltyGooglePassMockHandler(),
  getGetLoyaltyMemberWalletMockHandler(),
  getGetLoyaltyRewardItemsMockHandler(),
  getPutLoyaltyRewardItemsMockHandler(),
  getGetLoyaltySettingsMockHandler(),
  getPutLoyaltySettingsMockHandler(),
  getDeleteLoyaltySettingsMockHandler(),
  getGetLoyaltyStatsMockHandler(),
  getGetLoyaltyTapSettingsMockHandler(),
  getPutLoyaltyTapSettingsMockHandler(),
  getCreateLoyaltyTapStandMockHandler(),
  getDeleteLoyaltyTapStandMockHandler(),
  getUpdateLoyaltyTapStandMockHandler(),
  getRenewLoyaltyTapStandMockHandler(),
  getLoyaltyTapStandQrMockHandler(),
  getAcceptLoyaltyTapMockHandler(),
  getIgnoreLoyaltyTapMockHandler(),
  getGetLoyaltyTracksMockHandler(),
  getPutLoyaltyTracksMockHandler(),
  getGetLoyaltyWalletStatusMockHandler(),
  getMcpMockHandler(),
  getPutSizeBaseMockHandler(),
  getPutSizeRecipeMockHandler(),
  getListMenuItemsMockHandler(),
  getCreateMenuItemMockHandler(),
  getGetMenuItemMockHandler(),
  getDeleteMenuItemMockHandler(),
  getUpdateMenuItemMockHandler(),
  getListAddonSlotsMockHandler(),
  getCreateAddonSlotMockHandler(),
  getDeleteAddonSlotMockHandler(),
  getUpdateAddonSlotMockHandler(),
  getPutAllowedAddonsMockHandler(),
  getGetItemCostMockHandler(),
  getGetMenuItemDosesMockHandler(),
  getPutMenuItemDoseMockHandler(),
  getPutMenuItemDoseStopsMockHandler(),
  getDeleteMenuItemDoseStopsMockHandler(),
  getDuplicateItemMockHandler(),
  getPutMealMockHandler(),
  getPutModifierGroupsMockHandler(),
  getListOptionalFieldsMockHandler(),
  getCreateOptionalFieldMockHandler(),
  getDeleteOptionalFieldMockHandler(),
  getUpdateOptionalFieldMockHandler(),
  getPutItemOptionsMockHandler(),
  getListAddonOverridesMockHandler(),
  getUpsertAddonOverrideMockHandler(),
  getDeleteAddonOverrideMockHandler(),
  getPreviewMenuItemMockHandler(),
  getGetRecipeLinkMockHandler(),
  getDeleteRecipeLinkMockHandler(),
  getPutSizesMockHandler(),
  getUpsertSizeMockHandler(),
  getDeleteSizeMockHandler(),
  getGetStudioMockHandler(),
  getPutPriceOverrideMockHandler(),
  getDeletePriceOverrideMockHandler(),
  getBulkMenuMockHandler(),
  getGetMenuLintMockHandler(),
  getRunMetricsQueryMockHandler(),
  getSchemaMockHandler(),
  getListGroupsMockHandler(),
  getCreateGroupMockHandler(),
  getDeleteGroupMockHandler(),
  getPatchGroupMockHandler(),
  getPutModifierGroupAmountMockHandler(),
  getDeleteModifierGroupAmountMockHandler(),
  getCreateOptionMockHandler(),
  getGetGroupUsageMockHandler(),
  getDeleteOptionMockHandler(),
  getPatchOptionMockHandler(),
  getPutOptionRecipeMockHandler(),
  getListOpenTicketsMockHandler(),
  getCreateOpenTicketMockHandler(),
  getGetOpenTicketMockHandler(),
  getSetTicketCustomerMockHandler(),
  getVoidTicketLineMockHandler(),
  getAddRoundMockHandler(),
  getSettleOpenTicketMockHandler(),
  getMoveTicketTableMockHandler(),
  getVoidOpenTicketMockHandler(),
  getPublicOpenapiMockHandler(),
  getOrderFlowTapMockHandler(),
  getOrderFlowLiveMockHandler(),
  getOrderFlowOrderStepsMockHandler(),
  getListOrdersMockHandler(),
  getCreateOrderMockHandler(),
  getExportOrdersMockHandler(),
  getPreviewRecipeMockHandler(),
  getGetOrderMockHandler(),
  getVoidOrderMockHandler(),
  getListOrgsMockHandler(),
  getCreateOrgMockHandler(),
  getProvisionOrgMockHandler(),
  getListTemplatesMockHandler(),
  getGetOrgMockHandler(),
  getDeleteOrgMockHandler(),
  getUpdateOrgMockHandler(),
  getPutOrgAddonMockHandler(),
  getEndOrgAddonMockHandler(),
  getOrgBookingQrMockHandler(),
  getUploadOrgCardImageMockHandler(),
  getGetLinksPageMockHandler(),
  getPutLinksPageMockHandler(),
  getGetMenuDisplayMockHandler(),
  getPutMenuDisplayMockHandler(),
  getOrgLinksQrMockHandler(),
  getUploadOrgLogoMockHandler(),
  getOrgLoyaltyQrMockHandler(),
  getGetOrgModulesMockHandler(),
  getOfflineAuthBundleMockHandler(),
  getGetOnboardingMockHandler(),
  getCompleteOnboardingMockHandler(),
  getGetOrgPlanMockHandler(),
  getPutActiveTillMockHandler(),
  getOrgQrMockHandler(),
  getGetReadinessMockHandler(),
  getListRulesMockHandler(),
  getCreateRuleMockHandler(),
  getApplyRulesMockHandler(),
  getDeleteRuleMockHandler(),
  getPatchRuleMockHandler(),
  getListPaymentMethodsMockHandler(),
  getCreatePaymentMethodMockHandler(),
  getGetAvailabilityMockHandler(),
  getPutBranchAvailabilityMockHandler(),
  getPutDeviceAvailabilityMockHandler(),
  getPutUserAvailabilityMockHandler(),
  getGetEffectiveMockHandler(),
  getUpdatePaymentMethodMockHandler(),
  getActivatePaymentMethodMockHandler(),
  getDeactivatePaymentMethodMockHandler(),
  getGetPermissionMatrixMockHandler(),
  getGetRolePermissionsMockHandler(),
  getUpsertRolePermissionMockHandler(),
  getGetUserPermissionsMockHandler(),
  getUpsertUserPermissionMockHandler(),
  getDeleteUserPermissionMockHandler(),
  getGetProductionBomMockHandler(),
  getUpdateProductionBomMockHandler(),
  getCreateProductionBomVersionMockHandler(),
  getListProductionOrdersMockHandler(),
  getCreateProductionOrderMockHandler(),
  getGetProductionPlanMockHandler(),
  getGetStockAgeMockHandler(),
  getGetFactoryTodayMockHandler(),
  getUpdateProductionItemMockHandler(),
  getGetProductionOrderMockHandler(),
  getUpdateProductionOrderMockHandler(),
  getCancelProductionOrderMockHandler(),
  getCompleteProductionOrderMockHandler(),
  getGetProductionLabelsMockHandler(),
  getPreviewProductionOrderMockHandler(),
  getStartProductionOrderMockHandler(),
  getVoidProductionOrderMockHandler(),
  getListProductionBomsMockHandler(),
  getCreateProductionBomMockHandler(),
  getListProductionLocationsMockHandler(),
  getListProductionProductsMockHandler(),
  getProductionReportConsumptionMockHandler(),
  getProductionReportCostTrendMockHandler(),
  getProductionReportOutputMockHandler(),
  getProductionReportVarianceMockHandler(),
  getProductionReportYieldMockHandler(),
  getBookingBranchesMockHandler(),
  getCreatePublicBookingMockHandler(),
  getGetPublicBookingMockHandler(),
  getUpdatePublicBookingMockHandler(),
  getCancelPublicBookingMockHandler(),
  getPublicBranchesMockHandler(),
  getBookingInfoMockHandler(),
  getBookingSlotsMockHandler(),
  getPublicBranchCartQuoteMockHandler(),
  getDeliveryQuoteMockHandler(),
  getPublicMenuMockHandler(),
  getCreateDeliveryOrderMockHandler(),
  getGuestOrderHistoryMockHandler(),
  getGuestPastLocationsMockHandler(),
  getTrackDeliveryOrderMockHandler(),
  getPublicGeocodeMockHandler(),
  getPublicLoyaltyCardHeroMockHandler(),
  getLoyaltyCardMockHandler(),
  getLoyaltyCardOrdersMockHandler(),
  getSetLoyaltyCardPreferencesMockHandler(),
  getLoyaltyCardQrMockHandler(),
  getLoyaltyCardTapLinkMockHandler(),
  getLoyaltyJoinMockHandler(),
  getLoyaltyJoinInfoMockHandler(),
  getLoyaltyApplePassMockHandler(),
  getLoyaltyTapLinkMockHandler(),
  getLoyaltyTapUnlinkMockHandler(),
  getLoyaltyTapStandMockHandler(),
  getLoyaltyTapMockHandler(),
  getPublicMenuDisplayMockHandler(),
  getOrderFlowTrackMockHandler(),
  getOrderNowContextMockHandler(),
  getOrderNowCombineMockHandler(),
  getOrderNowReplaceIdentityMockHandler(),
  getPublicOrgBrandMockHandler(),
  getPublicOrgFaviconMockHandler(),
  getPublicOrgLinksMockHandler(),
  getOtpRequestMockHandler(),
  getOtpVerifyMockHandler(),
  getSignupMockHandler(),
  getSignupOtpMockHandler(),
  getSignupVerifyMockHandler(),
  getPublicTableOrderMockHandler(),
  getPublicTableMockHandler(),
  getPublicTableCartQuoteMockHandler(),
  getPublicTableMenuMockHandler(),
  getPublicTenantShellMockHandler(),
  getListPurchaseOrdersMockHandler(),
  getCreatePurchaseOrderMockHandler(),
  getReorderSuggestionsMockHandler(),
  getListPurchaseReturnsMockHandler(),
  getCreateReturnMockHandler(),
  getGetSupplierDocMockHandler(),
  getUpdateSupplierDocMockHandler(),
  getPutDocAllocationsMockHandler(),
  getCancelSupplierDocMockHandler(),
  getHoldSupplierDocMockHandler(),
  getGetDocMatchMockHandler(),
  getPostSupplierDocMockHandler(),
  getReverseSupplierDocMockHandler(),
  getGetPurchaseOrderMockHandler(),
  getUpdatePurchaseOrderMockHandler(),
  getListPurchaseOrderAlternativesMockHandler(),
  getApprovePurchaseOrderMockHandler(),
  getCancelPurchaseOrderMockHandler(),
  getClosePurchaseOrderShortMockHandler(),
  getListPoReceiptsMockHandler(),
  getReceivePurchaseOrderMockHandler(),
  getRejectPurchaseOrderMockHandler(),
  getSendPurchaseOrderMockHandler(),
  getSubmitPurchaseOrderMockHandler(),
  getGetPayablesAgingMockHandler(),
  getListSupplierDocsMockHandler(),
  getCreateSupplierDocMockHandler(),
  getBillFromOrdersMockHandler(),
  getGetPayablesDueMockHandler(),
  getListPurchaseLastPricesMockHandler(),
  getGetPayablesLedgerMockHandler(),
  getListOrgPurchaseOrdersMockHandler(),
  getListPaymentTermsMockHandler(),
  getCreatePaymentTermMockHandler(),
  getListSupplierPaymentsMockHandler(),
  getCreateSupplierPaymentMockHandler(),
  getScheduleSupplierPaymentsMockHandler(),
  getGetPurchasePriceMockHandler(),
  getListPriceLinesMockHandler(),
  getCreatePriceLineMockHandler(),
  getReportPurchasesMockHandler(),
  getReportInputVatMockHandler(),
  getReportMatchExceptionsMockHandler(),
  getReportOpenPosMockHandler(),
  getReportSupplierPerformanceMockHandler(),
  getReportPpvMockHandler(),
  getGetPurchasingSettingsMockHandler(),
  getPutPurchasingSettingsMockHandler(),
  getListSupplierBalancesMockHandler(),
  getListSuppliersMockHandler(),
  getCreateSupplierMockHandler(),
  getDeletePaymentTermMockHandler(),
  getUpdatePaymentTermMockHandler(),
  getGetSupplierPaymentMockHandler(),
  getPutPaymentAllocationsMockHandler(),
  getCancelSupplierPaymentMockHandler(),
  getPostSupplierPaymentMockHandler(),
  getReverseSupplierPaymentMockHandler(),
  getDeletePriceLineMockHandler(),
  getUpdatePriceLineMockHandler(),
  getDeleteSupplierMockHandler(),
  getUpdateSupplierMockHandler(),
  getGetSupplierStatementMockHandler(),
  getSetPushTokenMockHandler(),
  getDeletePushTokenMockHandler(),
  getListMarketingLinksMockHandler(),
  getCreateMarketingLinkMockHandler(),
  getStreamMockHandler(),
  getListBasesMockHandler(),
  getCreateBaseMockHandler(),
  getGetBaseMockHandler(),
  getDeleteBaseMockHandler(),
  getPatchBaseMockHandler(),
  getPutBaseLinesMockHandler(),
  getGetBaseUsageMockHandler(),
  getListAddonIngredientsMockHandler(),
  getUpsertAddonIngredientMockHandler(),
  getDeleteAddonIngredientMockHandler(),
  getGetRecipeBookMockHandler(),
  getListDrinkRecipesMockHandler(),
  getUpsertDrinkRecipeMockHandler(),
  getDeleteDrinkRecipeMockHandler(),
  getListStepPresetsMockHandler(),
  getListRecipeStepsMockHandler(),
  getPutRecipeStepsMockHandler(),
  getCreateRefundMockHandler(),
  getListOrderRefundsMockHandler(),
  getGetRefundMockHandler(),
  getBranchAddonSalesMockHandler(),
  getBranchChannelBreakdownMockHandler(),
  getBranchConsumptionMockHandler(),
  getBranchDeliverySalesMockHandler(),
  getBranchInventoryValuationMockHandler(),
  getBranchCombinedItemSalesMockHandler(),
  getBranchLowStockMockHandler(),
  getBranchMaterialCostTrendMockHandler(),
  getBranchPayoutsMockHandler(),
  getBranchPayoutRowsMockHandler(),
  getBranchPoLeadTimeMockHandler(),
  getBranchPosMetricsMockHandler(),
  getBranchSalesMockHandler(),
  getBranchSalesPeakDaysMockHandler(),
  getBranchSalesPeakHoursMockHandler(),
  getBranchSalesTimeseriesMockHandler(),
  getBranchShrinkageMockHandler(),
  getBranchStockMockHandler(),
  getBranchSupplierSpendMockHandler(),
  getBranchTellerStatsMockHandler(),
  getBranchTillSessionsMockHandler(),
  getBranchWaiterStatsMockHandler(),
  getBranchWasteReportMockHandler(),
  getBundlesReportMockHandler(),
  getComboMixMockHandler(),
  getOrderFlowSpeedReportMockHandler(),
  getAttendanceCorrectionsAuditMockHandler(),
  getOrgBranchComparisonMockHandler(),
  getOrgConsumptionMockHandler(),
  getDeductionOverridesAuditMockHandler(),
  getDiscountsAuditMockHandler(),
  getOrgInventoryValuationMockHandler(),
  getOrgLowStockMockHandler(),
  getLoyaltyAdjustmentsAuditMockHandler(),
  getManualDeductionsAuditMockHandler(),
  getOrgMaterialCostTrendMockHandler(),
  getOrgPoLeadTimeMockHandler(),
  getPriceOverridesMockHandler(),
  getRefundsAuditMockHandler(),
  getOrgShrinkageMockHandler(),
  getOrgSupplierSpendMockHandler(),
  getOrgTaxReportMockHandler(),
  getVoidsAuditMockHandler(),
  getWaiversAuditMockHandler(),
  getOrgWasteReportMockHandler(),
  getShiftDeductionsMockHandler(),
  getShiftSummaryMockHandler(),
  getTillDeductionsMockHandler(),
  getTillSummaryMockHandler(),
  getGetSettingsMockHandler(),
  getPutSettingsMockHandler(),
  getPutBranchChannelsMockHandler(),
  getDeleteBranchChannelsMockHandler(),
  getListShiftsMockHandler(),
  getGetCurrentShiftMockHandler(),
  getOpenShiftMockHandler(),
  getGetShiftMockHandler(),
  getLegacyAddShiftCashMovementMockHandler(),
  getCloseShiftMockHandler(),
  getForceCloseShiftMockHandler(),
  getGetShiftReportMockHandler(),
  getListStaffDrinksMockHandler(),
  getRecordStaffDrinkMockHandler(),
  getSummarizeStaffDrinksMockHandler(),
  getGetStaffPoolSettingsMockHandler(),
  getPutStaffPoolSettingsMockHandler(),
  getDeleteStaffPoolSettingsMockHandler(),
  getGetStaffPoolTodayMockHandler(),
  getListAdjustmentsMockHandler(),
  getCreateAdjustmentMockHandler(),
  getDecideAdjustmentMockHandler(),
  getStopAdjustmentMockHandler(),
  getRecordAdvanceMockHandler(),
  getReviewAdvanceMockHandler(),
  getListAttendanceMockHandler(),
  getCreateManualRecordMockHandler(),
  getPunchForMockHandler(),
  getGetAttendanceSettingsMockHandler(),
  getPutAttendanceSettingsMockHandler(),
  getListBranchRulesMockHandler(),
  getDeleteBranchRulesMockHandler(),
  getAttendanceSummaryMockHandler(),
  getTillPunchMockHandler(),
  getDeleteRecordMockHandler(),
  getCorrectRecordMockHandler(),
  getDecideCoverMockHandler(),
  getDecideOvertimeMockHandler(),
  getBranchPeopleMockHandler(),
  getListDepartmentsMockHandler(),
  getCreateDepartmentMockHandler(),
  getDeleteDepartmentMockHandler(),
  getUpdateDepartmentMockHandler(),
  getDisciplineReportMockHandler(),
  getDeleteDocumentMockHandler(),
  getListEmployeesMockHandler(),
  getCreateEmployeeMockHandler(),
  getLinkableUsersMockHandler(),
  getGetEmployeeMockHandler(),
  getPutEmployeeMockHandler(),
  getDeleteEmployeeMockHandler(),
  getRevokeDeviceMockHandler(),
  getListDocumentsMockHandler(),
  getCreateDocumentMockHandler(),
  getPutEmployeePreferencesMockHandler(),
  getPreferenceLogMockHandler(),
  getListExpenseAdvancesMockHandler(),
  getLogExpenseAdvanceMockHandler(),
  getClearExpenseAdvanceMockHandler(),
  getReassignExpenseAdvanceMockHandler(),
  getListAttendanceFlagsMockHandler(),
  getResolveFlagMockHandler(),
  getDecideHolidayMockHandler(),
  getMyAdjustmentsMockHandler(),
  getMyAdvancesMockHandler(),
  getCreateMyAdvanceMockHandler(),
  getMyAttendanceMockHandler(),
  getCheckInMockHandler(),
  getCheckOutMockHandler(),
  getMyContextMockHandler(),
  getOpenCoverMockHandler(),
  getMyCoverableMockHandler(),
  getMyExpenseAdvancesMockHandler(),
  getMyLeaveBalancesMockHandler(),
  getMyNotificationsMockHandler(),
  getReadNotificationsMockHandler(),
  getMyEstimateMockHandler(),
  getMyPayslipsMockHandler(),
  getPingMockHandler(),
  getPutPreferencesMockHandler(),
  getAcceptStaffPrivacyMockHandler(),
  getSetStaffPushTokenMockHandler(),
  getMyRequestsMockHandler(),
  getCreateMyRequestMockHandler(),
  getMyRosterMockHandler(),
  getMyScheduleMockHandler(),
  getStaffSignOutMockHandler(),
  getAskSwapMockHandler(),
  getAnswerSwapMockHandler(),
  getCancelSwapMockHandler(),
  getMyTodayMockHandler(),
  getListOpenShiftsMockHandler(),
  getPostOpenShiftMockHandler(),
  getCancelOpenShiftMockHandler(),
  getClaimOpenShiftMockHandler(),
  getDecideClaimMockHandler(),
  getWithdrawClaimMockHandler(),
  getListAdvancesMockHandler(),
  getCreateAdvanceAdminMockHandler(),
  getListAuditMockHandler(),
  getListBonusesMockHandler(),
  getDeleteBonusMockHandler(),
  getCurrentMockHandler(),
  getListDeductionsMockHandler(),
  getDeleteDeductionMockHandler(),
  getOverrideDeductionMockHandler(),
  getUnwaiveDeductionMockHandler(),
  getWaiveDeductionMockHandler(),
  getListPeriodsMockHandler(),
  getCreatePeriodMockHandler(),
  getDeletePeriodMockHandler(),
  getExportPeriodCsvMockHandler(),
  getGeneratePeriodMockHandler(),
  getListPayslipsMockHandler(),
  getMarkPaidMockHandler(),
  getPreviewPeriodMockHandler(),
  getSetPeriodStatusMockHandler(),
  getAdvancesMockHandler(),
  getLabourVsSalesMockHandler(),
  getPayrollHistoryMockHandler(),
  getListRequestsMockHandler(),
  getCreateRequestAdminMockHandler(),
  getDecideRequestMockHandler(),
  getRosterMockHandler(),
  getGetCoverageMockHandler(),
  getPutCoverageMockHandler(),
  getFairnessMockHandler(),
  getFairnessAuditsMockHandler(),
  getPublishMockHandler(),
  getSuggestionsMockHandler(),
  getDecideSuggestionMockHandler(),
  getListAssignmentsMockHandler(),
  getCreateAssignmentMockHandler(),
  getGetScheduledDayMockHandler(),
  getPutDayMockHandler(),
  getResetDayMockHandler(),
  getMoveShiftMockHandler(),
  getPutTimesMockHandler(),
  getPutOverrideMockHandler(),
  getDeleteOverrideMockHandler(),
  getDeleteAssignmentMockHandler(),
  getListSwapsMockHandler(),
  getDecideSwapMockHandler(),
  getTeamPresenceMockHandler(),
  getListWorkShiftsMockHandler(),
  getCreateWorkShiftMockHandler(),
  getDeleteWorkShiftMockHandler(),
  getUpdateWorkShiftMockHandler(),
  getListStocktakesMockHandler(),
  getCreateStocktakeMockHandler(),
  getGetStocktakeMockHandler(),
  getCancelStocktakeMockHandler(),
  getFinalizeStocktakeMockHandler(),
  getUpsertItemsMockHandler(),
  getVarianceReportMockHandler(),
  getGetAssetBundleMockHandler(),
  getTopUpMockHandler(),
  getPullMockHandler(),
  getReplayBatchMockHandler(),
  getLegacyListTillEntitiesMockHandler(),
  getListTillsMockHandler(),
  getGetCurrentTillMockHandler(),
  getListOpenTillsMockHandler(),
  getOpenTillMockHandler(),
  getGetOpenBillsNoticeMockHandler(),
  getGetTillMockHandler(),
  getDeleteTillMockHandler(),
  getListCashMovementsMockHandler(),
  getAddCashMovementMockHandler(),
  getCloseTillMockHandler(),
  getClosePreviewMockHandler(),
  getForceCloseTillMockHandler(),
  getListTillRefundsMockHandler(),
  getGetTillReportMockHandler(),
  getListSpotViewsMockHandler(),
  getCreateSpotViewMockHandler(),
  getListTimezonesMockHandler(),
  getUploadCategoryImageMockHandler(),
  getUploadMenuItemImageMockHandler(),
  getListUsersMockHandler(),
  getCreateUserMockHandler(),
  getSuggestPinMockHandler(),
  getGetUserMockHandler(),
  getDeleteUserMockHandler(),
  getUpdateUserMockHandler(),
  getListUserBranchesMockHandler(),
  getAssignBranchMockHandler(),
  getUnassignBranchMockHandler(),
  getWhatsappLogoutMockHandler(),
  getWhatsappPairMockHandler(),
  getWhatsappPauseMockHandler(),
  getWhatsappStatusMockHandler()
]
