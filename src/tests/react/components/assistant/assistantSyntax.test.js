// The assistant components import react-native, so their suites run only inside app-community; here we
// at least parse every file (JSX included) so a syntax error never reaches the app (app-community#2141).
const fs = require('fs')
const path = require('path')

const toolsDir = process.env.JEST_TOOLS_DIR || path.resolve(__dirname, '../../../../..')
const babel = require(require.resolve('@babel/core', { paths: [toolsDir] }))
const root = path.resolve(__dirname, '../../../../react')
const files = [
  ...fs.readdirSync(path.join(root, 'components/assistant')).filter(name => name.endsWith('.js')).map(name => path.join(root, 'components/assistant', name)),
  path.join(root, 'pages/displays/picking/index.js'),
]

describe('assistant files parse', () => {
  it.each(files.map(file => [path.relative(root, file), file]))('%s', (_name, file) => {
    expect(() => babel.parseSync(fs.readFileSync(file, 'utf8'), {
      babelrc: false,
      configFile: false,
      filename: file,
      presets: [require.resolve('@babel/preset-react', { paths: [toolsDir] })],
      sourceType: 'module',
    })).not.toThrow()
  })
})
