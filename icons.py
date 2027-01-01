#!/usr/bin/env python3
"""Gera os ícones PNG do Dia a Dia (quadrado azul com três barras brancas, como uma planilha).

Só usa a biblioteca padrão do Python. Corre no GitHub Actions antes de publicar.
"""
from __future__ import annotations

import struct
import zlib
from pathlib import Path

AZUL = (31, 111, 235)
BRANCO = (255, 255, 255)
BARRAS = (0.28, 0.50, 0.72)


def _png(lado: int) -> bytes:
    linhas = []
    for y in range(lado):
        linha = bytearray([0])
        py = (y + 0.5) / lado
        for x in range(lado):
            px = (x + 0.5) / lado
            dentro = False
            if 0.20 <= px <= 0.80:
                for cy in BARRAS:
                    if abs(py - cy) <= 0.042:
                        dentro = True
                        break
            linha += bytes(BRANCO if dentro else AZUL)
        linhas.append(bytes(linha))

    def bloco(tipo: bytes, dados: bytes) -> bytes:
        return struct.pack(">I", len(dados)) + tipo + dados + struct.pack(">I", zlib.crc32(tipo + dados) & 0xFFFFFFFF)

    return (
        b"\x89PNG\r\n\x1a\n"
        + bloco(b"IHDR", struct.pack(">IIBBBBB", lado, lado, 8, 2, 0, 0, 0))
        + bloco(b"IDAT", zlib.compress(b"".join(linhas), 9))
        + bloco(b"IEND", b"")
    )


def main() -> None:
    pasta = Path(__file__).resolve().parent
    for nome, lado in (("icon-192.png", 192), ("icon-512.png", 512), ("apple-touch-icon.png", 180)):
        (pasta / nome).write_bytes(_png(lado))
    print("Ícones gerados.")


if __name__ == "__main__":
    main()
