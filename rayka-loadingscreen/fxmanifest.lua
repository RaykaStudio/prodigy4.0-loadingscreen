fx_version "cerulean"
game "common"
lua54 "yes"
use_experimental_fxv2_oal "yes"

name "rayka-loadingscreen"
description "Rayka Loading Screen for Prodigy RP"
version "1.1.0"
author "Rayka"

loadscreen "ui/index.html"
loadscreen_manual_shutdown "yes"
loadscreen_cursor "yes"

files {
    "locales/*.json",
    "ui/index.html",
    "ui/assets/*",
    "ui/assets/fallback/*",
    "ui/locales/**/*.json"
}

shared_scripts {
    "config.lua"
}

client_scripts {
    "client/cl_main.lua"
}

server_scripts {
    "server/sv_main.lua"
}
