import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { modalInsetPadding } from './modalInsets'

const useModalInsetPadding = (base = 16) => modalInsetPadding(useSafeAreaInsets(), base)

export default useModalInsetPadding
