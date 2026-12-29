# Pokémon Puzzle Game

A picture swap puzzle with ten pictures and seven levels, from 3×3 to 9×9.

**▶ Play online:** https://hettige.github.io/Pokemon-Puzzle/

**Stack:** HTML · CSS · JavaScript. No libraries, no installation.

**Built by Mithun Hettige** for the JavaScript module during studies at NIBM, to practise drawing with pictures,
handling the mouse and keeping the game state in code. This version is a rebuild of that coursework.

> A student fan project, not for sale. Not affiliated with Nintendo or The Pokémon Company, who own Pokémon and its
> artwork.

![Choosing a puzzle](docs/home.jpg)

## Features

- Ten pictures and seven levels: 3×3, 4×4, 5×5, 6×6, 7×7, 8×8 and 9×9
- Drag and drop, tap to swap, or use the keyboard
- Sample picture, **Hint**, **Hold to peek** and piece numbers when you are stuck
- Timer, move counter, progress bar and pause
- Up to three stars for each solve, and a best time for every picture and level, kept in your browser
- Confetti and sound effects, with a sound on/off button
- Works on desktop and phones

## How to play

1. Pick a picture and a level.
2. Look at the finished picture, then press **Shuffle and start**.
3. Drag a piece onto another to swap them, or tap one and then the other.
4. Put every piece in its place.

| Action | Control |
| --- | --- |
| Pause | `P`, `Esc` or the **Pause** button |
| Hint | `H` or the **Hint** button |
| See the finished picture | Hold the **Hold to peek** button |

Fewer moves earn more stars, and each hint used counts against them.

## Screenshots

| Choose a puzzle | Solving |
| --- | --- |
| ![Home](docs/home.jpg) | ![Play](docs/play.jpg) |

## Run it on your computer

1. Download this project (green **Code** button → **Download ZIP**) and extract it.
2. Open `index.html` in Chrome or any modern browser.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Screens |
| `style.css` | Layout and appearance |
| `game.js` | Shuffling, swapping, scoring and records |
| `images/` | Puzzle pictures and artwork |
