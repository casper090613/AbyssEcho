async function requestSave(url, options) {
    try {
        const response = await fetch(url, options);
        if (response.status === 401) {
            window.location.assign("/");
            return { ok: false, status: 401, message: "登入已失效" };
        }

        let body;
        try {
            body = await response.json();
        } catch {
            body = null;
        }

        if (!response.ok) {
            return {
                ok: false,
                status: response.status,
                message: body && typeof body.message === "string"
                    ? body.message
                    : `存檔 API 錯誤（${response.status}）`
            };
        }
        if (!body || typeof body !== "object") {
            return { ok: false, status: response.status, message: "存檔 API 回應格式錯誤" };
        }
        return { ok: true, data: body };
    } catch {
        return { ok: false, status: 0, message: "無法連線至存檔 API" };
    }
}

function loadSave() {
    return requestSave("/api/save", {
        method: "GET",
        credentials: "same-origin"
    });
}

function saveGame(data, { keepalive = false } = {}) {
    let body;
    try {
        body = JSON.stringify(data);
    } catch {
        return Promise.resolve({ ok: false, status: 0, message: "存檔資料無法序列化" });
    }
    return requestSave("/api/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body,
        keepalive
    });
}
