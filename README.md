# Five or More - TypeScript Version

This is a TypeScript/JavaScript port of the GNOME Five or More game, originally written in Vala.

## About

Five or More is a puzzle game where you match five or more objects of the same type in a row to score points. The game continues until the board is completely filled.

## Building

1. Install dependencies:
```bash
npm install
```

2. Build the application:
```bash
npm run build
```

This will:
- Type-check all TypeScript files
- Bundle all code into a single `dist/bundle.js` file using esbuild
- Generate source maps for debugging

## Running

After building, open `index.html` in a web browser to play the game.

For development with automatic recompilation and bundling:
```bash
npm run watch
```

The bundler (esbuild) will watch for file changes and automatically rebuild.

## Game Rules

1. Click on a ball to select it
2. Click on an empty cell to move the selected ball there
3. Match 5 or more balls of the same color in a row (horizontally, vertically, or diagonally)
4. Matched balls disappear and you score points
5. After each move, new balls appear on the board
6. Game ends when the board is completely filled

## Keyboard Controls

- **Arrow Keys**: Move cursor
- **Space/Enter**: Select piece or destination
- **Ctrl+N**: Start new game
- **F1**: Show help
- **Ctrl+Q**: Quit

## License

This game is free software; you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation; either version 2, or (at your option) any later version.

TypeScript port by Claude Code.
