# Disband Troops 1.0.4

[Download 1.0.4](https://github.com/celticarms/Disband-Troops/releases/download/v1.0.4/Disband-Troops-1.0.4.zip) · [Release notes](https://github.com/celticarms/Disband-Troops/releases/tag/v1.0.4)

This solo Dropnauts mod lets you select one or more soldiers, review their names and confirm their dismissal. **Dismissal is permanent once saved.** Save first if you want the option to undo it. Turning the mod off does not bring dismissed troops back.

## Enable

If installing from the ZIP, extract the `local.disband` folder into the folder opened by **Mods → Open mods folder**. Check that `local.disband/mod.json` is directly inside the Mods folder.

Enable **Disband Troops** in the Mods menu, allow **Run code**, then choose **Reload mods**. You can load an existing campaign. No other mod is required.

When upgrading from an earlier version, replace the files inside the original `local.disband` folder. Dropnauts will ask you to allow the updated code again. Gameplay mods disable achievements for that campaign.

## Changes in 1.0.4

Restores the ship and Ground Forces controls on Steam build 27749666. The game changed its startup file and the way the mod finds the Return to service order. Dismissal rules and save data are unchanged.

## Aboard ship

Open **Ship → Crew → Dropnauts**. Choose **Disband** beside the team controls, tick the names, and choose **Review**. Use **Back** to change the list or **Cancel** to leave the roster alone. Confirm with **Disband**.

Each selected Dropnaut leaves the team and flight party, rejoins the crew and frees a bunk. The game handles kit as it does for **Return to service**. No recruitment costs are refunded. At least four living Dropnauts must remain, or more if the game requires it. Bring deployed troops home, allow wounded troops to recover and stand assigned pilots down first.

## At a colony

On the tactical map, expand **Ground Forces** in the roster and choose **Disband** below the hiring controls. Local hires leave duty and stop drawing upkeep. Their slots become available for new hires. Colony population stays the same. No credits or supplies are refunded.

Recall troops on missions and dismount vehicle crews before disbanding. Garrison troops, armed civilians and special assignments are excluded. The mod leaves the game's existing army and company controls alone.

## Compatibility

Targets Steam build 27749666 (0.1.0+20261229.0325.d04f608e). The game exposes the crew list but has no public mod API for individual dismissals. The script checks this build's startup file and internal order functions, and stops loading if it cannot identify them. Game updates may require a compatibility update.

The mod adds no campaign fields, content tables or random rolls. It disables disbanding during co-op. Disable the mod and reload before joining a group that does not have matching mod files, load order and code permission.
