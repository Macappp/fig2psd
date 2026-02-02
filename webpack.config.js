const HtmlWebpackPlugin = require('html-webpack-plugin');
const path = require('path');

// Custom plugin to inline scripts for Figma
class InlineChunkHtmlPlugin {
    constructor(htmlWebpackPlugin, tests) {
        this.htmlWebpackPlugin = htmlWebpackPlugin;
        this.tests = tests;
    }

    apply(compiler) {
        compiler.hooks.compilation.tap('InlineChunkHtmlPlugin', (compilation) => {
            const hooks = this.htmlWebpackPlugin.getHooks(compilation);
            hooks.alterAssetTags.tap('InlineChunkHtmlPlugin', (assets) => {
                assets.assetTags.scripts = assets.assetTags.scripts.map((tag) => {
                    if (tag.tagName === 'script' && tag.attributes.src) {
                        const scriptName = tag.attributes.src;
                        if (this.tests.some((test) => scriptName.match(test))) {
                            const asset = compilation.assets[scriptName];
                            if (asset) {
                                return {
                                    tagName: 'script',
                                    innerHTML: asset.source(),
                                    closeTag: true,
                                };
                            }
                        }
                    }
                    return tag;
                });
                return assets;
            });
        });
    }
}

module.exports = (env, argv) => ({
    mode: argv.mode === 'production' ? 'production' : 'development',
    devtool: argv.mode === 'production' ? false : 'inline-source-map',

    entry: {
        ui: './src/ui.ts',
        code: './src/code.ts',
    },

    module: {
        rules: [
            { test: /\.tsx?$/, use: 'ts-loader', exclude: /node_modules/ },
            { test: /\.css$/, use: ['style-loader', { loader: 'css-loader' }] },
            { test: /\.(png|jpg|gif|webp|svg)$/, loader: 'url-loader' },
        ],
    },

    resolve: { extensions: ['.tsx', '.ts', '.jsx', '.js'] },

    output: {
        filename: '[name].js',
        path: path.resolve(__dirname, 'dist'),
        publicPath: '', // Important for keeping paths relative if needed, though we are inlining
    },

    plugins: [
        new HtmlWebpackPlugin({
            template: './src/ui.html',
            filename: 'ui.html',
            chunks: ['ui'],
            inject: 'body',
            cache: false
        }),
        new InlineChunkHtmlPlugin(HtmlWebpackPlugin, [/ui/]),
    ],
});
