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

import { Game } from './game.js';

export interface Settings {
    theme: string;
    onThemeChanged?: (theme: string) => void;
}

export class ThemeRenderer {
    static readonly DEFAULT_SPRITE_SIZE = 20;
    static readonly themes = [
        "balls.svg",
        "shapes.svg",
        "tango.svg"
    ];

    private spriteSize = ThemeRenderer.DEFAULT_SPRITE_SIZE;
    private themeImage: HTMLImageElement | null = null;
    private themePath: string = '';
    private isThemeChanged = false;

    public onThemeChanged?: () => void;

    constructor(private settings: Settings) {
        this.changeTheme(this.settings.theme);

        // Listen for settings changes
        if (this.settings.onThemeChanged) {
            const originalHandler = this.settings.onThemeChanged;
            this.settings.onThemeChanged = (theme: string) => {
                originalHandler(theme);
                this.changeTheme(theme);
            };
        }
    }

    private changeTheme(themeName: string): void {
        this.loadTheme(`data/${themeName}`);
    }

    private loadTheme(themePath: string): void {
        this.themePath = themePath;
        this.themeImage = new Image();
        this.themeImage.onload = () => {
            this.isThemeChanged = true;
            this.onThemeChanged?.();
        };
        this.themeImage.onerror = () => {
            console.error(`Unable to load theme: ${themePath}`);
            // Try loading default theme
            const defaultTheme = ThemeRenderer.themes[0];
            if (themePath !== `data/${defaultTheme}`) {
                this.loadTheme(`data/${defaultTheme}`);
            }
        };
        this.themeImage.src = themePath;
    }

    renderSprite(
        type: number,
        animation: number,
        x: number,
        y: number,
        size: number
    ): SVGElement | null {
        if (!this.themeImage || !this.themeImage.complete) {
            return null;
        }

        // Calculate sprite sheet dimensions
        const spriteSheetHeight = this.themeImage.height;
        const themeSpriteSize = spriteSheetHeight / Game.N_TYPES;

        // Calculate source rectangle in the sprite sheet
        const srcX = animation * themeSpriteSize;
        const srcY = type * themeSpriteSize;

        // Create a unique clip path ID
        const clipId = `clip-${type}-${animation}-${x}-${y}-${Math.random().toString(36).substr(2, 9)}`;

        // Create the SVG structure with proper clipping
        const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        const clipPath = document.createElementNS('http://www.w3.org/2000/svg', 'clipPath');
        clipPath.setAttribute('id', clipId);

        const clipRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        clipRect.setAttribute('x', '0');
        clipRect.setAttribute('y', '0');
        clipRect.setAttribute('width', size.toString());
        clipRect.setAttribute('height', size.toString());
        clipPath.appendChild(clipRect);
        defs.appendChild(clipPath);

        // Create a group positioned at the target location
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.setAttribute('transform', `translate(${x}, ${y})`);
        g.setAttribute('clip-path', `url(#${clipId})`);

        g.appendChild(defs);

        // Create the image element
        // Position it relative to the group (so at 0,0) and translate by negative source position
        const img = document.createElementNS('http://www.w3.org/2000/svg', 'image');
        img.setAttributeNS('http://www.w3.org/1999/xlink', 'href', this.themePath);

        // Scale the entire sprite sheet to match the desired size
        const scaleX = size / themeSpriteSize;
        const scaleY = size / themeSpriteSize;

        img.setAttribute('x', (-srcX * scaleX).toString());
        img.setAttribute('y', (-srcY * scaleY).toString());
        img.setAttribute('width', (this.themeImage.width * scaleX).toString());
        img.setAttribute('height', (this.themeImage.height * scaleY).toString());

        g.appendChild(img);

        return g;
    }
}
