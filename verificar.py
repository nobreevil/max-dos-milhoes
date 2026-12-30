"""Audita tempos de origem de cada plano antes da renderização."""
import csv
import sys
from math import isfinite

FPS = 60


def verificar(arquivo):
    falhas = 0
    with open(arquivo, encoding="utf8") as entrada:
        for linha, plano in enumerate(csv.DictReader(entrada), 2):
            inicio, fim, fps, origens = map(float, (plano[k] for k in
                ("inicio", "fim", "fps", "quadros_distintos")))
            if not all(map(isfinite, (inicio, fim, fps, origens))) or not (
                0 <= inicio < fim and fps > 0 and origens.is_integer() and origens > 0):
                raise ValueError(f"Linha {linha} inválida")
            if fps != FPS:
                falhas += 1
                print(f"Linha {linha} · {fps:g} fps. O projeto exige {FPS} fps.")
            total = round(fim*FPS) - round(inicio*FPS)
            if total <= 0:
                raise ValueError(f"Plano vazio na linha {linha}")
            if origens < total:
                falhas += 1
                print(f"{inicio:.2f}s · {plano['plano']} · {int(origens)}/{total} quadros. Renderize mais {total-int(origens)} ou encurte.")
    return int(falhas > 0)

if __name__ == "__main__":
    sys.exit(verificar(sys.argv[1]))
