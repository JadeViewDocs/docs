---
title: Menu window design
description: How JadeView menu windows draw their backdrops, reveal their content, and open submenus.
order: 2
group:
  title: "Standards"
  order: -1
---

# Menu window design

**Open where the action starts, make the choices clear, and get out of the way when the action is done.**

This standard covers **menu windows drawn by JadeView**: standalone popups, menu bar flyouts, WebView context menus when JadeView draws them, and their submenus. A fixed menu bar is an entry point, not the popup window itself. Menus drawn by the browser or operating system may look or move differently.

## How the backdrop is drawn

The backdrop, outline, and interactive content are separate layers. On Windows 11, when transparency is available, the system compositor supplies acrylic behind a mask that matches the popup outline. Text, icons, and row highlights are drawn above it so they don't blur with the background. The border marks the boundary, and the shadow sits outside the panel so it remains distinguishable over a similar color.

Acrylic responds to **what's behind the menu**, not the wallpaper tint used by [JadeMica](/en-US/docs/spec/window-materials). A menu over a mica window doesn't need to copy the window material. Make sure text, icons, and selection also work against a solid fill.

| Environment | Menu window appearance |
| :--- | :--- |
| Windows 11 with acrylic available | Uses acrylic within the menu outline. Menu content stays sharp. |
| Windows 11 with transparency disabled, in a remote session, in battery saver, or when acrylic is unavailable | Uses a solid fill. High contrast uses system contrast colors and omits the custom shadow. |
| Windows 10 | Uses a solid fill without the Windows 11 acrylic backdrop. |
| Linux | Uses a solid fill. Transparent areas around rounded edges depend on desktop compositing; don't design for Windows acrylic here. |

On Windows, the default is **12JC**. When an owner window uses **16JC or 20JC**, the popup and its submenus follow that preset. The shape and material are separate: a solid fallback doesn't require a different corner preset. See [Corner standards](/en-US/docs/spec/corner-standard).

## How the backdrop becomes the menu surface

On Windows 11, JadeView starts with the compositor’s sample of what sits behind the menu (Host Backdrop). JadeView then applies a menu-specific brightness and tint treatment. This isn't a drop in opacity for the entire menu or a translucent gray rectangle over the page.

1. **Sample behind the menu.** The underlying colors and brightness influence the result, but the panel isn't a direct copy of the background.
2. **Set the brightness, then tint if the theme calls for it.** Light mode uses a near-white base and a luminosity blend only. Dark mode uses a deep gray base and adds a small amount of gray tint so bright colors behind the menu are less distracting.
3. **Mask the material, then draw the foreground.** A separate stroke follows the rounded outline. Text, shortcut hints, icons, and highlights sit above the material and don't participate in either blend. The shadow sits outside the outline and doesn't replace the stroke.

Over the same colorful content, the light menu reads near white and the dark menu reads deep gray, with a little color coming through from behind. Regular JadeView windows can also use acrylic, but their backdrop is blended differently, so the two surfaces do not look the same.

![Light acrylic, dark acrylic, and a solid menu fallback over the same backdrop](/screenshot/menu-window-material.en.svg)

*Illustration, not sampled runtime colors. The result depends on what is behind the menu; a single RGBA value does not describe the material.*

## The menu stroke is not a window frame

The menu can follow the owner's corner preset without copying the owner's stroke color, width policy, or opacity. A 20JC context menu and its 20JC owner still have distinct borders.

- **Acrylic menu:** A fine, subdued stroke follows the inside of the rounded edge. It defines the panel without making it look framed.
- **Solid menu:** The line stays fine. On a dark solid background, it turns lighter so it remains visible. High contrast uses system colors.
- **Regular window:** The frame is more pronounced and can become stronger when the window snaps or transparency is off. A menu anchored to that window does not copy the stronger stroke.

Check a menu across both bright and dark areas of the same page. **The surface color can change; text should remain sharp, and the stroke shouldn't grow heavier just because the owner has a heavier frame.** Turn transparency off and verify that the solid menu still feels complete.

## Opening, settling, and dismissing

![Three stages of a menu reveal: anchor the position, reveal from the anchored edge, then show the full panel and shadow](/screenshot/menu-window-motion.en.svg)

- **Place it before revealing it.** On Windows, the menu normally opens downward from the trigger. Near the bottom edge, it opens upward instead, keeping the edge nearest the trigger anchored.
- **Reveal the panel without scaling its text.** The menu draws its first frame before showing, then reveals more of the panel without scaling the labels or icons. The opening slows as the panel settles. The custom shadow fades in once the panel is fully revealed, rather than giving away the full footprint early.
- **Dismiss without reversing the opening.** On Windows, choosing a command, pressing Escape, or clicking outside can hide the menu immediately. It doesn't need to finish opening or play a separate exit animation. With a submenu open, Escape dismisses the current level first.
- **Respect system settings.** When Windows menu animations or interface animations are off, the menu appears directly. GTK handles the reveal on Linux; the Windows direction, shadow, and animation timing aren't cross-platform promises.

*The diagram illustrates the sequence, not recorded frames.*

## Connect submenus to their parent

Use an arrow to signal a submenu, and keep its parent row highlighted while the submenu is open. **Hover waits briefly; an intentional click doesn't wait for that hover delay.** On Windows, submenus normally open to the right. If there isn't room, they can open to the left while staying close to the parent row. Don't make people steer precisely through a narrow path to reach a command.

![Parent row highlight, cascading submenu, and shortcut hints](/screenshot/menu-window-cascade.en.svg)

Keep common actions at the first level. Use a submenu for related, less frequent choices. Separate irreversible actions from everyday ones; don't rely only on text color to identify them. Give shortcut hints and selection marks distinct positions so they don't crowd the action label.

## Example: a web dropdown backed by a menu window

![Three states of the View dropdown: List view on the button, an open menu, and Grid view selected after dismissal](/screenshot/menu-window-select.en.svg)

1. **Before opening.** The web page’s View button shows the current value, List view. The button stays part of the page and anchors the menu.
2. **While open.** A separate JadeView menu window presents the choices, rather than a popup drawn inside the web page. It opens from the button edge, or upward near the bottom of the screen. A checkmark shows the current value; a highlight only shows which choice the pointer is over.
3. **After selection.** Choosing Grid view closes the menu and updates the button to Grid view. Pressing Escape leaves the value unchanged. Keyboard users should be able to return to the button and continue.

This works well for a short list with one selection and no search field. **A built-in web dropdown does not automatically become a JadeView menu window.** The page supplies the trigger, and the menu window presents the choices. Keep longer or searchable pickers in the web component.

## Check before shipping

- Open a menu from a button, a WebView context click, and the menu bar. Check that each popup stays near its trigger.
- Open a menu near the bottom edge and a submenu near the right edge. Verify that the connection to the trigger or parent row is still clear when the direction changes.
- Inspect labels, disabled items, and selection in light and dark scenes, with a solid fallback and with high contrast. Turn animations off and check that the menu is immediately usable.

## Related documentation

- [Popup menu API](/en-US/docs/v3api/menu/menu-api)
- [WebView context menu API](/en-US/docs/v3api/menu/context-menu-api)
- [Window menu bar API](/en-US/docs/v3api/window/window-menu)
