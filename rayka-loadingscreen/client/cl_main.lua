local hidden = false
local closing = false
local waitingForSpace = false
local continueRequested = false
local quickPlayName = nil
local quickPlayRequested = false

local function sendLoadingScreenMsg(msg)
    SendLoadingScreenMessage(json.encode(msg))
end

local function shutdown(dontFadeIn)
    closing = true
    sendLoadingScreenMsg({ hide = true })
    Wait(1000)
    ShutdownLoadingScreenNui()
    ShutdownLoadingScreen()
    if not dontFadeIn then
        DoScreenFadeIn(1000)
        while not IsScreenFadedIn() do
            Wait(0)
        end
    end
    hidden = true
    closing = false
end

function Hide(dontFadeIn, quickPlay)
    if hidden or closing or waitingForSpace then return end

    if dontFadeIn then
        CreateThread(function() shutdown(true) end)
        return
    end

    if Config.SkipContinue or GetConvarInt("loadingscreen_skipContinue", 0) == 1 then
        CreateThread(function() shutdown(false) end)
        return
    end

    waitingForSpace = true
    continueRequested = false
    quickPlayName = type(quickPlay) == "string" and quickPlay ~= "" and quickPlay or nil
    sendLoadingScreenMsg({ ready = true, quickPlay = quickPlayName })

    CreateThread(function()
        while not continueRequested do
            Wait(0)
        end
        waitingForSpace = false
        if quickPlayRequested then
            DoScreenFadeOut(0)
        end
        shutdown(quickPlayRequested)
    end)
end
exports("Hide", Hide)

function IsActive()
    return not hidden
end
exports("IsActive", IsActive)

function WasQuickPlay()
    return quickPlayRequested
end
exports("WasQuickPlay", WasQuickPlay)

RegisterNUICallback("continue", function(_, cb)
    if waitingForSpace then
        continueRequested = true
    end
    cb({})
end)

RegisterNUICallback("quickPlay", function(_, cb)
    if waitingForSpace and quickPlayName then
        quickPlayRequested = true
        continueRequested = true
    end
    cb({})
end)

RegisterNetEvent("rayka-loadingscreen:hide", function(dontFadeIn, quickPlay)
    Hide(dontFadeIn, quickPlay)
end)

RegisterNetEvent("rayka-loadingscreen:sync", function(payload)
    if hidden or type(payload) ~= "table" then return end
    sendLoadingScreenMsg(payload)
end)

CreateThread(function()
    while not NetworkIsSessionStarted() do
        Wait(250)
    end

    TriggerServerEvent("rayka-loadingscreen:requestSync")

    if not Config.AutoHide then return end

    while not NetworkIsPlayerActive(PlayerId()) do
        Wait(250)
    end

    Wait(Config.AutoHideDelay or 1500)

    local quickPlay = nil
    if Config.QuickPlay then
        quickPlay = GetPlayerName(PlayerId())
    end

    Hide(false, quickPlay)
end)
