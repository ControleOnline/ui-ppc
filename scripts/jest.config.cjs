// Standalone jest config for ui-ppc CI (ui-ppc#55). The module has no devDependencies of its own:
// the workflow installs jest + babel in a separate prefix and points JEST_TOOLS_DIR to it, so the
// @controleonline/* runtime dependencies are never installed here.
// Only suites that run without the app runtime (react-native, stores) are listed; suites that import
// react-native keep running inside app-community, where the whole app is installed.
const path = require('path')

const toolsDir = process.env.JEST_TOOLS_DIR || path.resolve(__dirname, '..')
const fromTools = name => require.resolve(name, {paths: [toolsDir]})

module.exports = {
  rootDir: path.resolve(__dirname, '..'),
  testEnvironment: 'node',
  testMatch: [
    '<rootDir>/src/tests/react/components/assistant/assistantRules.test.js',
    '<rootDir>/src/tests/react/components/assistant/assistantSyntax.test.js',
    '<rootDir>/src/tests/react/components/scanner/cameraSupport.test.js',
    '<rootDir>/src/tests/react/components/scanner/cameraGuard.test.js',
    '<rootDir>/src/tests/react/components/scanner/embeddedCameraScan.test.js',
    '<rootDir>/src/tests/react/components/scanner/jsBarcodeDecoder.test.js',
    '<rootDir>/src/tests/react/pages/displays/orders/marketplace/labelPanelTexts.test.js',
    '<rootDir>/src/tests/react/pages/displays/orders/marketplace/labelPanelState.test.js',
    '<rootDir>/src/tests/react/pages/displays/picking/pickingStock.test.js',
    '<rootDir>/src/tests/react/pages/displays/picking/pickingSyntax.test.js',
    '<rootDir>/src/tests/react/pages/displayListDefaultTable.test.js',
    '<rootDir>/src/tests/react/pages/displays/displayRouting.test.js',
    '<rootDir>/src/tests/react/pages/displays/routingTexts.test.js',
    '<rootDir>/src/tests/react/pages/displays/orders/DisplayDeliveryMap.shared.test.js',
    '<rootDir>/src/tests/react/pages/displays/orders/marketplace/labelOrderIds.test.js',
    '<rootDir>/src/tests/react/pages/displays/orders/conferenceAutoPrint.test.js',
    '<rootDir>/src/tests/react/pages/displays/orders/displayOrderQuantityPrefix.test.js',
    '<rootDir>/src/tests/react/pages/displays/orders/marketplace/fulfillment.test.js',
    '<rootDir>/src/tests/react/pages/displays/orders/marketplace/labelPrintSetting.test.js',
    '<rootDir>/src/tests/react/pages/displays/orders/marketplace/labelPrintTarget.test.js',
    '<rootDir>/src/tests/react/pages/displays/orders/marketplace/printQueueSource.test.js',
    '<rootDir>/src/tests/react/pages/displays/orders/marketplace/printQueueRows.test.js',
    '<rootDir>/src/tests/react/pages/displays/orders/marketplace/productConference.test.js',
    '<rootDir>/src/tests/react/pages/displays/orders/marketplace/scanAlert.test.js',
    '<rootDir>/src/tests/react/pages/displays/orders/marketplace/shipmentCounter.test.js',
    '<rootDir>/src/tests/react/pages/displays/orders/marketplace/workedToday.test.js',
    '<rootDir>/src/tests/react/pages/displays/orders/operationalInsights.utils.test.js',
    '<rootDir>/src/tests/react/pages/displays/orders/orderVisibility.test.js',
    '<rootDir>/src/tests/react/pages/displays/orders/ordersTopCounter.test.js',
    '<rootDir>/src/tests/react/pages/displays/orders/ordersRealtimeRefresh.test.js',
    '<rootDir>/src/tests/react/pages/displays/picking/pickingPolling.test.js',
    '<rootDir>/src/tests/react/pages/displays/picking/pickingRecheck.test.js',
    '<rootDir>/src/tests/react/pages/displays/picking/pickingLists.test.js',
    '<rootDir>/src/tests/react/pages/displays/picking/pickingDetail.test.js',
    '<rootDir>/src/tests/react/pages/displays/picking/pickingRules.test.js',
    '<rootDir>/src/tests/react/pages/displays/picking/scanSound.test.js',
    '<rootDir>/src/tests/react/pages/displays/products/autoPrint.test.js',
    '<rootDir>/src/tests/react/utils/displayPresentation.test.js',
    '<rootDir>/src/tests/react/utils/modalInsets.test.js',
    '<rootDir>/src/tests/react/utils/orderProductMerge.test.js',
    '<rootDir>/src/tests/react/utils/productionItemPolicy.test.js',
  ],
  transform: {
    '\\.[jt]sx?$': [
      fromTools('babel-jest'),
      {
        babelrc: false,
        configFile: false,
        presets: [[fromTools('@babel/preset-env'), {targets: {node: 'current'}}], fromTools('@babel/preset-react')],
      },
    ],
  },
}
