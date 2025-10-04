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
import { Piece } from './piece.js';
import { Settings, ThemeRenderer } from './theme-renderer.js';

export class NextPiecesWidget {
    private svg: SVGSVGElement;
    private piecesGroup: SVGGElement;
    private localPiecesQueue: Piece[];
    private widgetHeight = -1;

    constructor(
        _settings: Settings,
        private game: Game,
        private theme: ThemeRenderer,
        svgElement: SVGSVGElement
    ) {
        this.svg = svgElement;

        this.piecesGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        this.piecesGroup.setAttribute('id', 'next-pieces');
        this.svg.appendChild(this.piecesGroup);

        this.setQueueSize();
        this.localPiecesQueue = this.game.nextPiecesQueue;

        // Set up event listeners
        this.game.onQueueChanged = (queue) => this.queueChangedCb(queue);

        // Initial draw
        this.draw();
    }

    private setQueueSize(): void {
        this.svg.setAttribute('width', (ThemeRenderer.DEFAULT_SPRITE_SIZE * this.game.nNextPieces).toString());
        this.svg.setAttribute('height', ThemeRenderer.DEFAULT_SPRITE_SIZE.toString());
    }

    private queueChangedCb(nextPiecesQueue: Piece[]): void {
        this.localPiecesQueue = nextPiecesQueue;
        this.draw();
    }

    private draw(): void {
        if (this.widgetHeight === -1) {
            const height = this.svg.getAttribute('height');
            this.widgetHeight = height ? parseInt(height) : ThemeRenderer.DEFAULT_SPRITE_SIZE;
        }

        // Clear existing pieces
        while (this.piecesGroup.firstChild) {
            this.piecesGroup.removeChild(this.piecesGroup.firstChild);
        }

        for (let i = 0; i < this.localPiecesQueue.length; i++) {
            const spriteElement = this.theme.renderSprite(
                this.localPiecesQueue[i].id,
                0,
                i * ThemeRenderer.DEFAULT_SPRITE_SIZE,
                (this.widgetHeight / 2) - (ThemeRenderer.DEFAULT_SPRITE_SIZE / 2),
                ThemeRenderer.DEFAULT_SPRITE_SIZE
            );
            if (spriteElement) {
                this.piecesGroup.appendChild(spriteElement);
            }
        }
    }
}
