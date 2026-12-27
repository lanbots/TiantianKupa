var kupa;
(function (kupa) {
    /**
     * 本地存储服务（Core 层）
     * 封装 localStorage 读写并带内存缓存与异常兜底（兼容无痕模式或小游戏沙盒）。
     */
    var StorageService = /** @class */ (function () {
        function StorageService() {
        }
        /** 读取存档（优先返回内存缓存） */
        StorageService.load = function () {
            if (StorageService.cache) {
                return StorageService.cache;
            }
            var defaults = {
                bestScore: 0,
                bestDistance: 0,
                totalCoins: 0,
                muted: false
            };
            try {
                if (typeof window !== "undefined" && window.localStorage) {
                    var raw = window.localStorage.getItem(StorageService.STORAGE_KEY);
                    if (raw) {
                        var parsed = JSON.parse(raw);
                        if (typeof parsed.bestScore === "number")
                            defaults.bestScore = parsed.bestScore;
                        if (typeof parsed.bestDistance === "number")
                            defaults.bestDistance = parsed.bestDistance;
                        if (typeof parsed.totalCoins === "number")
                            defaults.totalCoins = parsed.totalCoins;
                        if (typeof parsed.muted === "boolean")
                            defaults.muted = parsed.muted;
                    }
                }
            }
            catch (e) {
                // 忽略隐私模式或沙盒环境下的 localStorage 访问异常
            }
            StorageService.cache = defaults;
            return defaults;
        };
        /** 写入存档并同步更新内存缓存 */
        StorageService.save = function (data) {
            StorageService.cache = data;
            try {
                if (typeof window !== "undefined" && window.localStorage) {
                    window.localStorage.setItem(StorageService.STORAGE_KEY, JSON.stringify(data));
                }
            }
            catch (e) {
                // 忽略写入异常
            }
        };
        StorageService.STORAGE_KEY = "tiantian_kupa_save_v1";
        StorageService.cache = null;
        return StorageService;
    }());
    kupa.StorageService = StorageService;
})(kupa || (kupa = {}));
