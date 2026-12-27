/// 阅读 api.d.ts 查看文档
///<reference path="api.d.ts"/>

import { CompilePlugin, ExmlPlugin, ManifestPlugin, UglifyPlugin, RenamePlugin } from 'built-in';

const config: ResourceManagerConfig = {
    buildConfig: (params) => {
        const { command, version } = params;

        if (command == 'build') {
            const outputDir = 'bin-debug';
            return {
                outputDir,
                commands: [
                    new ExmlPlugin('debug'),
                    new CompilePlugin({ libraryType: "debug", defines: { DEBUG: true, RELEASE: false } }),
                    new ManifestPlugin({ output: "manifest.json" })
                ]
            };
        } else if (command == 'publish') {
            const outputDir = `bin-release/web/${version}`;
            return {
                outputDir,
                commands: [
                    new ExmlPlugin('commonjs'),
                    new CompilePlugin({ libraryType: "release", defines: { DEBUG: false, RELEASE: true } }),
                    new UglifyPlugin([{
                        sources: ["main.js"],
                        target: "main.min.js"
                    }]),
                    new RenamePlugin({
                        verbose: true, hash: 'crc32', matchers: [
                            { from: "**/*.js", to: "[path][name]_[hash].[ext]" }
                        ]
                    }),
                    new ManifestPlugin({ output: "manifest.json" })
                ]
            };
        } else {
            throw `unknown command : ${params.command}`;
        }
    },

    mergeSelector: () => undefined,

    typeSelector: (path) => {
        const ext = path.substr(path.lastIndexOf(".") + 1);
        const typeMap = {
            "jpg": "image",
            "png": "image",
            "webp": "image",
            "json": "json",
            "fnt": "font",
            "pvr": "pvr",
            "mp3": "sound",
            "zip": "zip",
            "sheet": "sheet",
            "exml": "text"
        };
        return typeMap[ext];
    }
};

export = config;
