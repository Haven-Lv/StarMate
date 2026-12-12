chrome.sidePanel.setPanelBehavior({openPanelOnActionClick:true}).catch(console.error)
chrome.storage.local.setAccessLevel({accessLevel:"TRUSTED_CONTEXTS"})
