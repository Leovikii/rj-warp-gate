import type { AppErrorKind } from '../domain/errors';

type Locale = 'zh_CN' | 'zh_TW' | 'en_US';
type LocalizedText = Record<Locale, string>;

const localizationMap = {
    access_denied: { zh_CN: '访问受限', zh_TW: '存取受限', en_US: 'Access denied' },
    pending: { zh_CN: '待检索', zh_TW: '待檢索', en_US: 'Pending' },
    available: { zh_CN: '可试听', zh_TW: '可試聽', en_US: 'Available' },
    result_count: { zh_CN: '{count} 条结果', zh_TW: '{count} 筆結果', en_US: 'Results: {count}' },
    searching: {
        zh_CN: "检索中...",
        zh_TW: "檢索中...",
        en_US: "Searching..."
    },
    no_resources: {
        zh_CN: "暂无资源",
        zh_TW: "暫無資源",
        en_US: "No resources"
    },
    go_to_asmrone: {
        zh_CN: "去 ASMR ONE 试听",
        zh_TW: "去 ASMR ONE 試聽",
        en_US: "Listen on ASMR ONE"
    },
    sign_in: {
        zh_CN: "登入",
        zh_TW: "登入",
        en_US: "Sign in"
    },
    search_queue_timeout: {
        zh_CN: "队列繁忙，请稍后重试",
        zh_TW: "佇列繁忙，請稍後重試",
        en_US: "Queue busy, retry later"
    },
    click_to_retry: {
        zh_CN: "重试",
        zh_TW: "重試",
        en_US: "Retry"
    },

    copy_diagnostics: {
        zh_CN: "复制诊断信息",
        zh_TW: "複製診斷資訊",
        en_US: "Copy diagnostics"
    },

    diagnostics_copied: {
        zh_CN: "已复制",
        zh_TW: "已複製",
        en_US: "Copied"
    },

    click_to_copy_title: {
        zh_CN: "复制标题",
        zh_TW: "複製標題",
        en_US: "Copy title"
    },

    dl_count: {
        zh_CN: "销量",
        zh_TW: "銷量",
        en_US: "Sales"
    },

    genre: {
        zh_CN: "分类",
        zh_TW: "分類",
        en_US: "Genre"
    },

    voice_actor: {
        zh_CN: "声优",
        zh_TW: "聲優",
        en_US: "Voice Actor"
    },

    work_type_comic: {
        zh_CN: "漫画",
        zh_TW: "漫畫",
        en_US: "Manga"
    },

    work_type_game: {
        zh_CN: "游戏",
        zh_TW: "遊戲",
        en_US: "Game"
    },

    work_type_illustration: {
        zh_CN: "CG・插画",
        zh_TW: "CG・插畫",
        en_US: "CG + Illustrations"
    },

    work_type_music: {
        zh_CN: "音乐",
        zh_TW: "音樂",
        en_US: "Music"
    },

    work_type_novel: {
        zh_CN: "小说",
        zh_TW: "小說",
        en_US: "Novel"
    },

    work_type_other: {
        zh_CN: "其他",
        zh_TW: "其他",
        en_US: "Miscellaneous"
    },

    work_type_tool: {
        zh_CN: "工具/装饰",
        zh_TW: "工具/配件",
        en_US: "Tools / Accessories"
    },

    work_type_video: {
        zh_CN: "视频",
        zh_TW: "影片",
        en_US: "Video"
    },

    work_type_voice: {
        zh_CN: "音声・ASMR",
        zh_TW: "聲音作品・ASMR",
        en_US: "Voice / ASMR"
    },

    work_type_voice_comic: {
        zh_CN: "音声漫画",
        zh_TW: "有聲漫畫",
        en_US: "Voiced Comics"
    },

    switch_to_light_mode: {
        zh_CN: "☀️ 白天模式",
        zh_TW: "☀️ 白天模式",
        en_US: "☀️ Light Mode"
    },

    switch_to_dark_mode: {
        zh_CN: "🌙 夜间模式",
        zh_TW: "🌙 夜間模式",
        en_US: "🌙 Dark Mode"
    }
} satisfies Record<string, LocalizedText>;

type LocalizationKey = keyof typeof localizationMap;

function getLocale(): Locale {
    const lang = navigator.language.toLowerCase();
    if (!lang.includes('zh')) return 'en_US';
    return lang.includes('cn') || lang.includes('sg') || lang === 'zh' ? 'zh_CN' : 'zh_TW';
}

export function localize(key: LocalizationKey): string {
    return localizationMap[key][getLocale()];
}

const errorMessages = {
    'network': { zh_CN: '网络连接失败', zh_TW: '網路連線失敗', en_US: 'Network connection failed' },
    'timeout': { zh_CN: '请求超时', zh_TW: '請求逾時', en_US: 'Request timed out' },
    'aborted': { zh_CN: '请求已取消', zh_TW: '請求已取消', en_US: 'Request canceled' },
    'http': { zh_CN: '服务器返回错误', zh_TW: '伺服器回傳錯誤', en_US: 'Server error' },
    'not-found': { zh_CN: '未找到作品', zh_TW: '找不到作品', en_US: 'Work not found' },
    'unauthorized': { zh_CN: '未登录', zh_TW: '未登入', en_US: 'Not signed in' },
    'rate-limited': { zh_CN: '请求过于频繁，请稍后重试', zh_TW: '請求過於頻繁，請稍後再試', en_US: 'Too many requests. Try again later.' },
    'parse': { zh_CN: '无法解析返回内容', zh_TW: '無法解析回傳內容', en_US: 'Could not read the response' },
    'invalid-data': { zh_CN: '返回数据不完整', zh_TW: '回傳資料不完整', en_US: 'Incomplete response data' },
} satisfies Record<AppErrorKind, LocalizedText>;

export function localizeError(kind: AppErrorKind): string {
    return errorMessages[kind][getLocale()];
}
