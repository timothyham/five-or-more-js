/*
 * Color lines for GNOME
 * Copyright © 1999 Free Software Foundation
 * Authors: Robert Szokovacs <szo@szo.hu>
 *          Szabolcs Ban <shooby@gnome.hu>
 *          Karuna Grewal <karunagrewal98@gmail.com>
 *          Ruxandra Simion <ruxandra.simion93@gmail.com>
 * Copyright © 2007 Christian Persch
 *
 * This game is free software; you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation; either version 2, or (at your option)
 * any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program; if not, see <https://www.gnu.org/licenses/>.
 */

import { Game, StatusMessage } from './game.js';
import { View } from './view.js';
import { Settings, ThemeRenderer } from './theme-renderer.js';
import { NextPiecesWidget } from './next-pieces-widget.js';

export interface GameSettings extends Settings {
    size: number;
    backgroundColor: string;
}

export class GameWindow {
    private game: Game;
    private theme: ThemeRenderer;
    private view: View;
    private _nextPiecesWidget: NextPiecesWidget;

    private statusMessages = [
        "Match five objects of the same type in a row to score!",
        "You can't move there!",
        "Game Over!",
        "Score: %d"
    ];

    constructor(
        private settings: GameSettings,
        private gameSvg: SVGSVGElement,
        private previewSvg: SVGSVGElement,
        private statusElement: HTMLElement
    ) {
        // Initialize game
        this.game = new Game(this.settings.size);
        this.theme = new ThemeRenderer(this.settings);

        // Initialize view
        this.view = new View(this.game, this.theme, this.gameSvg);
        this.view.backgroundColor = this.settings.backgroundColor;

        // Initialize next pieces widget
        this._nextPiecesWidget = new NextPiecesWidget(
            this.settings,
            this.game,
            this.theme,
            this.previewSvg
        );

        // Set up game event handlers
        this.game.onScoreChanged = (score) => {
            this.setStatusMessage(this.statusMessages[StatusMessage.NONE].replace('%d', score.toString()));
        };

        this.game.onStatusMessageChanged = (message) => {
            this.setStatusMessage(
                this.statusMessages[message].replace('%d', this.game.score.toString())
            );
        };

        this.game.onGameOver = () => {
            this.onGameOver();
        };

        // Set initial status message
        this.setStatusMessage(this.statusMessages[this.game.statusMessage]);

        // Set up resize handler
        this.setupResizeHandler();
    }

    private setupResizeHandler(): void {
        let resizeTimeout: number | null = null;
        window.addEventListener('resize', () => {
            // Debounce resize events
            if (resizeTimeout !== null) {
                clearTimeout(resizeTimeout);
            }
            resizeTimeout = window.setTimeout(() => {
                this.handleResize();
                resizeTimeout = null;
            }, 150);
        });

        // Initial sizing
        this.handleResize();
    }

    private handleResize(): void {
        // The SVG will scale automatically via CSS, but we need to redraw
        // to ensure everything is properly rendered
        const rect = this.gameSvg.getBoundingClientRect();
        this.view.resize(rect.width, rect.height);
    }

    private setStatusMessage(message: string): void {
        this.statusElement.textContent = message;
    }

    private onGameOver(): void {
        // Save the score
        this.saveScore(this.game.score, this.game.scoreCurrentCategory || 'Medium');

        // Show game over message
        alert(`Game Over!\n\nYour score: ${this.game.score}\n\nClick "Scores" to view high scores.`);
    }

    private saveScore(score: number, category: string): void {
        const storageKey = `highscores-${category}`;
        const scoresJson = localStorage.getItem(storageKey);
        const scores: Array<{score: number, date: string}> = scoresJson ? JSON.parse(scoresJson) : [];

        // Add new score
        scores.push({
            score: score,
            date: new Date().toLocaleDateString()
        });

        // Sort by score (descending) and keep top 10
        scores.sort((a, b) => b.score - a.score);
        const topScores = scores.slice(0, 10);

        localStorage.setItem(storageKey, JSON.stringify(topScores));
    }

    private getScores(category: string): Array<{score: number, date: string}> {
        const storageKey = `highscores-${category}`;
        const scoresJson = localStorage.getItem(storageKey);
        return scoresJson ? JSON.parse(scoresJson) : [];
    }

    newGame(): void {
        const size = this.settings.size;
        const nRows = Game.gameDifficulty[size].nRows;
        const nCols = Game.gameDifficulty[size].nCols;

        if (this.game.score > 0 && !this.game.isGameOver) {
            const confirmed = confirm(
                `Are you sure you want to start a new ${nRows} × ${nCols} game?`
            );
            if (!confirmed) {
                return;
            }
        }

        this.game.newGame(size);
    }

    changeSize(size: number): void {
        this.settings.size = size;
    }

    changeTheme(theme: string): void {
        this.settings.theme = theme;
        this.settings.onThemeChanged?.(theme);
    }

    changeBackgroundColor(color: string): void {
        this.settings.backgroundColor = color;
        this.view.backgroundColor = color;
    }

    resetBackgroundColor(): void {
        this.changeBackgroundColor(View.defaultBackgroundColor);
    }

    showScores(): void {
        const categories = ['Small', 'Medium', 'Large'];
        let message = '🏆 HIGH SCORES 🏆\n\n';

        for (const category of categories) {
            const scores = this.getScores(category);
            message += `${category} Board:\n`;

            if (scores.length === 0) {
                message += '  No scores yet\n';
            } else {
                scores.forEach((entry, index) => {
                    message += `  ${index + 1}. ${entry.score} pts (${entry.date})\n`;
                });
            }
            message += '\n';
        }

        alert(message);
    }

    showAbout(): void {
        const message = `Five or More

A GNOME puzzle game

Version: 48.1.0 (TypeScript Web Port)

GNOME port of the once-popular Color Lines game.

Authors:
• Robert Szokovacs
• Szabolcs Bán
• Karuna Grewal
• Ruxandra Simion

TypeScript port by Claude Code

License: GNU General Public License v2.0+

https://wiki.gnome.org/Apps/Five%20or%20more`;

        alert(message);
    }

    showHelp(): void {
        const message = `HOW TO PLAY

Goal:
Match 5 or more balls of the same color in a row to score points.

Rules:
1. Click on a ball to select it
2. Click on an empty cell to move the selected ball there
3. The ball will move if there's a clear path
4. Match 5+ balls horizontally, vertically, or diagonally
5. Matched balls disappear and you score points
6. After each move, new balls appear on the board
7. Game ends when the board is completely filled

Keyboard Controls:
• Arrow Keys - Move cursor
• Space/Enter - Select piece or destination
• Ctrl+N - New game
• Ctrl+Q - Quit
• F1 - Show this help

Scoring:
Longer chains of matches give higher scores!

Good luck!`;

        alert(message);
    }
}
