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
import { ThemeRenderer } from './theme-renderer.js';

export class View {
    private static readonly MINIMUM_BOARD_SIZE = 700;
    static readonly defaultBackgroundColor = "rgb(117,144,174)";

    private svg: SVGSVGElement;
    private backgroundRect: SVGRectElement;
    private gridGroup: SVGGElement;
    private piecesGroup: SVGGElement;
    private cursorRect: SVGRectElement | null = null;
    private pathGroup: SVGGElement;
    private pieceSize = 0;
    private cellX = 0;
    private cellY = 0;
    private startX = -1;
    private startY = -1;
    private endX = -1;
    private endY = -1;
    private showCursor = false;
    private keyboardCursorX = -1;
    private keyboardCursorY = -1;
    private animationState = 0;
    private animationId: number | null = null;

    private _backgroundColor = View.defaultBackgroundColor;

    constructor(
        private game: Game,
        private theme: ThemeRenderer,
        svgElement: SVGSVGElement
    ) {
        this.svg = svgElement;

        // Set up viewBox if not already set
        if (!this.svg.getAttribute('viewBox')) {
            this.svg.setAttribute('viewBox', `0 0 ${View.MINIMUM_BOARD_SIZE} ${View.MINIMUM_BOARD_SIZE}`);
            this.svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        }

        // Create SVG groups and elements
        this.backgroundRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        this.backgroundRect.setAttribute('width', '100%');
        this.backgroundRect.setAttribute('height', '100%');
        this.backgroundRect.setAttribute('fill', this._backgroundColor);
        this.svg.appendChild(this.backgroundRect);

        this.gridGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        this.gridGroup.setAttribute('id', 'grid');
        this.gridGroup.setAttribute('pointer-events', 'none');
        this.svg.appendChild(this.gridGroup);

        this.piecesGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        this.piecesGroup.setAttribute('id', 'pieces');
        this.piecesGroup.setAttribute('pointer-events', 'none');
        this.svg.appendChild(this.piecesGroup);

        this.pathGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        this.pathGroup.setAttribute('id', 'path');
        this.pathGroup.setAttribute('pointer-events', 'none');
        this.svg.appendChild(this.pathGroup);

        this.updateSizes(View.MINIMUM_BOARD_SIZE, View.MINIMUM_BOARD_SIZE);

        // Set up event listeners
        this.initKeyboard();
        this.initMouse();

        // Game event listeners
        this.game.board!.onBoardChanged = () => {
            this.startX = -1;
            this.startY = -1;
            this.endX = -1;
            this.endY = -1;
            this.showCursor = false;
            this.keyboardCursorX = -1;
            this.keyboardCursorY = -1;
            const width = parseInt(this.svg.getAttribute('width') || View.MINIMUM_BOARD_SIZE.toString());
            const height = parseInt(this.svg.getAttribute('height') || View.MINIMUM_BOARD_SIZE.toString());
            this.updateSizes(width, height);
            this.draw();
        };

        this.game.board!.onGridChanged = () => this.draw();
        this.game.onCurrentPathCellPosChanged = () => this.draw();

        this.theme.onThemeChanged = () => {
            this.game.board!.gridChanged();
            this.game.onQueueChanged?.(this.game.nextPiecesQueue);
            this.draw();
        };

        // Initial draw
        this.draw();
    }

    get backgroundColor(): string {
        return this._backgroundColor;
    }

    set backgroundColor(value: string) {
        this._backgroundColor = value;
        this.draw();
    }

    private initKeyboard(): void {
        this.svg.tabIndex = 0; // Make SVG focusable
        this.svg.addEventListener('keydown', (e) => this.onKeyPressed(e));
    }

    private onKeyPressed(event: KeyboardEvent): boolean {
        switch (event.key) {
            case 'ArrowLeft':
                this.moveKeyboardCursor(-1, 0);
                break;
            case 'ArrowRight':
                this.moveKeyboardCursor(1, 0);
                break;
            case 'ArrowUp':
                this.moveKeyboardCursor(0, -1);
                break;
            case 'ArrowDown':
                this.moveKeyboardCursor(0, 1);
                break;
            case 'Home':
                this.moveKeyboardCursor(-999, 0);
                break;
            case 'End':
                this.moveKeyboardCursor(999, 0);
                break;
            case 'PageUp':
                this.moveKeyboardCursor(0, -999);
                break;
            case 'PageDown':
                this.moveKeyboardCursor(0, 999);
                break;
            case ' ':
            case 'Enter':
                if (this.showCursor) {
                    this.cellClicked(this.keyboardCursorX, this.keyboardCursorY);
                }
                break;
            default:
                return false;
        }

        event.preventDefault();
        return true;
    }

    private moveKeyboardCursor(x: number, y: number): void {
        if (!this.showCursor) {
            this.showCursor = true;
        }

        this.keyboardCursorX += x;
        if (this.keyboardCursorX < 0)
            this.keyboardCursorX = 0;
        if (this.keyboardCursorX >= this.game.nCols)
            this.keyboardCursorX = this.game.nCols - 1;

        this.keyboardCursorY += y;
        if (this.keyboardCursorY < 0)
            this.keyboardCursorY = 0;
        if (this.keyboardCursorY >= this.game.nRows)
            this.keyboardCursorY = this.game.nRows - 1;

        this.draw();
    }

    private initMouse(): void {
        this.svg.addEventListener('click', (e) => this.onClick(e));
    }

    private onClick(event: MouseEvent): void {
        if (this.game.animating) {
            return;
        }

        if (this.showCursor) {
            this.showCursor = false;
        }

        // Convert screen coordinates to SVG coordinates
        const pt = this.svg.createSVGPoint();
        pt.x = event.clientX;
        pt.y = event.clientY;

        const svgP = pt.matrixTransform(this.svg.getScreenCTM()!.inverse());
        const x = svgP.x;
        const y = svgP.y;

        this.cellX = Math.floor(x / this.pieceSize);
        this.cellY = Math.floor(y / this.pieceSize);

        this.cellClicked(this.cellX, this.cellY);
    }

    private cellClicked(cellX: number, cellY: number): void {
        if (cellX >= this.game.nCols || cellY >= this.game.nRows) {
            return;
        }

        this.keyboardCursorX = cellX;
        this.keyboardCursorY = cellY;

        // if selected cell is not empty, set start
        if (this.game.board!.getPiece(cellY, cellX) !== null) {
            if (this.animationId !== null) {
                clearInterval(this.animationId);
                this.animationId = null;
            }

            if (this.startX === cellX && this.startY === cellY) {
                this.startX = -1;
                this.startY = -1;
                this.animationState = 0;
                this.draw();
                return;
            }

            this.startX = cellX;
            this.startY = cellY;

            this.animationId = window.setInterval(() => this.animateClicked(), 100);
        }
        // if selected cell is empty and start is set, and cell is empty, set end
        else if (this.game.board!.getPiece(cellY, cellX) === null && this.startX !== -1 && this.startY !== -1) {
            if (this.game.statusMessage !== StatusMessage.NONE) {
                this.game.statusMessage = StatusMessage.NONE;
            }

            this.endX = cellX;
            this.endY = cellY;

            const move = this.game.makeMove(this.startY, this.startX, this.endY, this.endX);

            if (!move) {
                return;
            }

            this.startX = -1;
            this.startY = -1;

            if (this.animationId !== null) {
                clearInterval(this.animationId);
                this.animationId = null;
            }
        }
    }

    private animateClicked(): void {
        this.animationState = (this.animationState + 1) % Game.N_ANIMATIONS;
        this.draw();
    }

    private updateSizes(width: number, _height: number): void {
        this.pieceSize = Math.floor((width - 1) / this.game.nCols);
    }

    private fillBackground(): void {
        this.backgroundRect.setAttribute('fill', this.backgroundColor);
    }

    private drawGridlines(): void {
        // Clear existing grid
        while (this.gridGroup.firstChild) {
            this.gridGroup.removeChild(this.gridGroup.firstChild);
        }

        const boardWidth = this.pieceSize * this.game.nCols;
        const boardHeight = this.pieceSize * this.game.nRows;

        // Vertical lines
        for (let i = this.pieceSize; i < boardWidth; i += this.pieceSize) {
            const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            line.setAttribute('x1', (i + 0.5).toString());
            line.setAttribute('y1', '0.5');
            line.setAttribute('x2', (i + 0.5).toString());
            line.setAttribute('y2', (boardHeight + 0.5).toString());
            line.setAttribute('stroke', '#000000');
            line.setAttribute('stroke-width', '1');
            this.gridGroup.appendChild(line);
        }

        // Horizontal lines
        for (let i = this.pieceSize; i < boardHeight; i += this.pieceSize) {
            const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            line.setAttribute('x1', '0.5');
            line.setAttribute('y1', (i + 0.5).toString());
            line.setAttribute('x2', (boardWidth + 0.5).toString());
            line.setAttribute('y2', (i + 0.5).toString());
            line.setAttribute('stroke', '#000000');
            line.setAttribute('stroke-width', '1');
            this.gridGroup.appendChild(line);
        }

        // Border
        const border = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        border.setAttribute('x', '1');
        border.setAttribute('y', '1');
        border.setAttribute('width', boardWidth.toString());
        border.setAttribute('height', boardHeight.toString());
        border.setAttribute('fill', 'none');
        border.setAttribute('stroke', '#000000');
        border.setAttribute('stroke-width', '1');
        this.gridGroup.appendChild(border);
    }

    private drawCursorBox(): void {
        // Remove existing cursor
        if (this.cursorRect) {
            this.cursorRect.remove();
            this.cursorRect = null;
        }

        if (this.showCursor) {
            const x = this.keyboardCursorX * this.pieceSize + 1;
            const y = this.keyboardCursorY * this.pieceSize + 1;
            const width = this.pieceSize - 1;
            const height = this.pieceSize - 1;

            this.cursorRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            this.cursorRect.setAttribute('x', x.toString());
            this.cursorRect.setAttribute('y', y.toString());
            this.cursorRect.setAttribute('width', width.toString());
            this.cursorRect.setAttribute('height', height.toString());
            this.cursorRect.setAttribute('fill', 'none');
            this.cursorRect.setAttribute('stroke', '#000000');
            this.cursorRect.setAttribute('stroke-width', '2');
            this.svg.appendChild(this.cursorRect);
        }
    }

    private drawShapes(): void {
        // Clear existing pieces
        while (this.piecesGroup.firstChild) {
            this.piecesGroup.removeChild(this.piecesGroup.firstChild);
        }

        for (let row = 0; row < this.game.nRows; row++) {
            for (let col = 0; col < this.game.nCols; col++) {
                const piece = this.game.board!.getPiece(row, col);
                if (piece !== null) {
                    const spriteElement = this.theme.renderSprite(
                        piece.id,
                        (this.startX === col && this.startY === row) ? this.animationState : 0,
                        col * this.pieceSize,
                        row * this.pieceSize,
                        this.pieceSize
                    );
                    if (spriteElement) {
                        this.piecesGroup.appendChild(spriteElement);
                    }
                }
            }
        }
    }

    private drawPath(): void {
        // Clear existing path
        while (this.pathGroup.firstChild) {
            this.pathGroup.removeChild(this.pathGroup.firstChild);
        }

        if (this.game.currentPath && this.game.currentPath.length > 0 &&
            this.game.currentPathCellPos !== -1 && this.game.animatingPiece) {
            const currentCell = this.game.currentPath[this.game.currentPathCellPos];
            const spriteElement = this.theme.renderSprite(
                this.game.animatingPiece.id,
                this.animationState,
                currentCell.col * this.pieceSize,
                currentCell.row * this.pieceSize,
                this.pieceSize
            );
            if (spriteElement) {
                this.pathGroup.appendChild(spriteElement);
            }
        }
    }

    draw(): void {
        this.fillBackground();
        this.drawGridlines();
        this.drawShapes();
        this.drawCursorBox();
        this.drawPath();
    }

    resize(width: number, height: number): void {
        // When using viewBox, we don't need to change the coordinate system
        // Just ensure the SVG dimensions are set (though CSS may override)
        // The viewBox keeps our internal coordinate system at 700x700
        // So we recalculate based on the viewBox dimensions, not the rendered size
        const viewBox = this.svg.getAttribute('viewBox');
        if (viewBox) {
            const [, , vbWidth, vbHeight] = viewBox.split(' ').map(Number);
            this.updateSizes(vbWidth, vbHeight);
        } else {
            this.svg.setAttribute('width', width.toString());
            this.svg.setAttribute('height', height.toString());
            this.updateSizes(width, height);
        }
        this.draw();
    }
}
