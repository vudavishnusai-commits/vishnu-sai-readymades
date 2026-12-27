"use client";

import * as THREE from "three";

export type FabricKind = "wool" | "satin" | "denim" | "silk" | "gold";

const cache = new Map<FabricKind, THREE.CanvasTexture>();

function makeTexture(
  kind: FabricKind,
  draw: (ctx: CanvasRenderingContext2D, size: number) => void,
  repeat: number
): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) draw(ctx, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.needsUpdate = true;
  cache.set(kind, tex);
  return tex;
}

/**
 * Generates lightweight procedural PBR bump/roughness textures via offscreen canvas.
 * Zero network download bytes and cached globally across renders.
 */
export function getFabricTexture(kind: FabricKind): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const existing = cache.get(kind);
  if (existing) return existing;

  switch (kind) {
    case "wool":
      return makeTexture(
        kind,
        (ctx, size) => {
          ctx.fillStyle = "#808080";
          ctx.fillRect(0, 0, size, size);
          for (let y = 0; y < size; y += 2) {
            for (let x = 0; x < size; x += 2) {
              const alt = ((x + y) / 2) % 2 === 0;
              ctx.fillStyle = alt ? "#969696" : "#6c6c6c";
              ctx.fillRect(x, y, 2, 1);
            }
          }
          // Fine diagonal tailored suiting twill
          ctx.strokeStyle = "rgba(255,255,255,0.08)";
          ctx.lineWidth = 1;
          for (let i = -size; i < size * 2; i += 6) {
            ctx.beginPath();
            ctx.moveTo(i, 0);
            ctx.lineTo(i + size, size);
            ctx.stroke();
          }
        },
        6
      );

    case "satin":
      return makeTexture(
        kind,
        (ctx, size) => {
          const grad = ctx.createLinearGradient(0, 0, size, size);
          grad.addColorStop(0, "#757575");
          grad.addColorStop(0.5, "#b0b0b0");
          grad.addColorStop(1, "#707070");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, size, size);
          ctx.fillStyle = "rgba(255,255,255,0.08)";
          for (let y = 0; y < size; y += 3) {
            ctx.fillRect(0, y, size, 1);
          }
        },
        4
      );

    case "denim":
      return makeTexture(
        kind,
        (ctx, size) => {
          ctx.fillStyle = "#5a5a5a";
          ctx.fillRect(0, 0, size, size);
          // Classic diagonal selvedge denim twill
          for (let i = -size; i < size * 2; i += 4) {
            ctx.strokeStyle = i % 8 === 0 ? "#a5a5a5" : "#404040";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(i, 0);
            ctx.lineTo(i + size, size);
            ctx.stroke();
          }
          ctx.fillStyle = "rgba(200,200,200,0.07)";
          for (let y = 0; y < size; y += 4) {
            ctx.fillRect(0, y, size, 1);
          }
        },
        8
      );

    case "silk":
      return makeTexture(
        kind,
        (ctx, size) => {
          ctx.fillStyle = "#7a7a7a";
          ctx.fillRect(0, 0, size, size);
          // Subtle zari diamond lattice
          ctx.strokeStyle = "rgba(230,205,140,0.28)";
          ctx.lineWidth = 1;
          const step = 16;
          for (let y = 0; y < size; y += step) {
            for (let x = 0; x < size; x += step) {
              ctx.beginPath();
              ctx.moveTo(x + step / 2, y);
              ctx.lineTo(x + step, y + step / 2);
              ctx.lineTo(x + step / 2, y + step);
              ctx.lineTo(x, y + step / 2);
              ctx.closePath();
              ctx.stroke();
            }
          }
        },
        5
      );

    case "gold":
      return makeTexture(
        kind,
        (ctx, size) => {
          ctx.fillStyle = "#888888";
          ctx.fillRect(0, 0, size, size);
          for (let y = 0; y < size; y += 1) {
            const v = 115 + Math.floor(Math.sin(y * 0.7) * 18 + Math.random() * 14);
            ctx.fillStyle = `rgb(${v},${v},${v})`;
            ctx.fillRect(0, y, size, 1);
          }
        },
        3
      );
  }
}
