local resourceName = GetCurrentResourceName()
local logPrefix = "[rayka-loadingscreen] "
local lastSync = {}

local state = {
    changelog = Config.Changelog,
    notice = Config.Notice,
    socials = Config.Socials,
    slides = Config.Slides
}

local function log(message)
    print(logPrefix .. message)
end

local function debugLog(message)
    if Config.Debug then
        log(message)
    end
end

local function loadChangelogFile()
    if not Config.ChangelogFile or Config.ChangelogFile == "" then
        return false
    end

    local raw = LoadResourceFile(resourceName, Config.ChangelogFile)
    if not raw or raw == "" then
        return false
    end

    local ok, decoded = pcall(json.decode, raw)
    if not ok or type(decoded) ~= "table" then
        log("changelog file is not valid json: " .. tostring(Config.ChangelogFile))
        return false
    end

    state.changelog = decoded
    return true
end

local function getLocale()
    local locale = GetConvar("rayka_loadingscreen_locale", Config.Locale or "en")
    if locale == "" then
        return "en"
    end
    return locale
end

local function buildPayload()
    return {
        serverName = Config.ServerName,
        locale = getLocale(),
        notice = state.notice or "",
        socials = state.socials or {},
        changelog = state.changelog or { days = {} },
        slides = state.slides or {},
        slideBaseUrl = Config.SlideBaseUrl,
        creditName = Config.CreditName,
        discordUrl = Config.Links and Config.Links.discord or nil,
        websiteUrl = Config.Links and Config.Links.website or nil,
        teamspeakUrl = Config.Links and Config.Links.teamspeak or nil
    }
end

local function sendSync(player)
    player = tonumber(player)
    if not player or player <= 0 then return end
    TriggerClientEvent("rayka-loadingscreen:sync", player, buildPayload())
end

local function pushAll()
    local payload = buildPayload()
    for _, player in ipairs(GetPlayers()) do
        TriggerClientEvent("rayka-loadingscreen:sync", tonumber(player), payload)
    end
end

AddEventHandler("playerConnecting", function(_, _, deferrals)
    deferrals.defer()
    Wait(0)
    local ok, err = pcall(function()
        deferrals.handover(buildPayload())
    end)
    if not ok then
        debugLog("handover failed: " .. tostring(err))
    end
    deferrals.done()
end)

RegisterNetEvent("rayka-loadingscreen:requestSync", function()
    local src = source
    local now = GetGameTimer()
    local previous = lastSync[src]
    if previous and now - previous < (Config.SyncCooldown or 3000) then return end
    lastSync[src] = now
    sendSync(src)
end)

AddEventHandler("playerDropped", function()
    lastSync[source] = nil
end)

AddEventHandler("onResourceStart", function(name)
    if name ~= resourceName then return end
    loadChangelogFile()
    pushAll()
end)

RegisterCommand("raykaload", function(source, args)
    if source ~= 0 then return end

    local action = args[1] and args[1]:lower() or "help"

    if action == "reload" then
        local ok = loadChangelogFile()
        pushAll()
        log(ok and "changelog reloaded from file" or "changelog file not loaded, using config")
    elseif action == "notice" then
        table.remove(args, 1)
        state.notice = table.concat(args, " ")
        pushAll()
        log("notice updated")
    elseif action == "push" then
        pushAll()
        log("pushed to " .. #GetPlayers() .. " players")
    elseif action == "status" then
        local days = state.changelog and state.changelog.days and #state.changelog.days or 0
        log(("server=%s locale=%s days=%d slides=%d socials=%d"):format(
            tostring(Config.ServerName),
            getLocale(),
            days,
            #(state.slides or {}),
            #(state.socials or {})
        ))
    else
        log("usage: raykaload reload | notice <text> | push | status")
    end
end, true)

exports("GetPayload", buildPayload)

exports("SetNotice", function(text)
    state.notice = tostring(text or "")
    pushAll()
end)

exports("SetChangelog", function(changelog)
    if type(changelog) ~= "table" then return false end
    state.changelog = changelog
    pushAll()
    return true
end)

exports("AddChangelogDay", function(day)
    if type(day) ~= "table" or type(day.changes) ~= "table" then return false end
    state.changelog = state.changelog or { days = {} }
    state.changelog.days = state.changelog.days or {}
    table.insert(state.changelog.days, 1, day)
    pushAll()
    return true
end)

exports("ReloadChangelog", function()
    local ok = loadChangelogFile()
    pushAll()
    return ok
end)

exports("PushAll", pushAll)

loadChangelogFile()
