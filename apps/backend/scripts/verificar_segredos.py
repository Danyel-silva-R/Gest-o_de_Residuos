"""Falha (exit 1) se arquivos versionados do repositorio contiverem segredo.

Uso: python scripts/verificar_segredos.py
A raiz vem de `git rev-parse --show-toplevel`, entao o script vale para o monorepo
inteiro. Nunca imprime o trecho encontrado: so o prefixo mascarado e a linha.
"""

import re
import subprocess
import sys
from pathlib import Path

PADROES = {
    r"-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----": "chave privada",
    r"\bsk-[A-Za-z0-9]{20,}": "chave OpenAI/similar",
    r"AIza[0-9A-Za-z\-_]{35}": "chave Google",
    r"ghp_[0-9A-Za-z]{36}": "token GitHub",
    r"\bAKIA[0-9A-Z]{16}\b": "chave AWS",
    r"(?<!\d)\d{3}\.\d{3}\.\d{3}-\d{2}(?!\d)": "CPF no codigo",
}

# Arquivos cujo conteudo e esperado (padroes do proprio script e valores falsos)
PERMITIDOS = {
    "apps/backend/scripts/verificar_segredos.py",
    "apps/backend/.env.example",
}
NOMES_SENSIVEIS = {".env", ".env.producao", ".env.local"}


def arquivos_versionados(raiz: Path) -> list[Path]:
    saida = subprocess.run(
        ["git", "-C", str(raiz), "ls-files", "--cached", "--others", "--exclude-standard"],
        capture_output=True,
        text=True,
        check=True,
    ).stdout
    return [raiz / linha for linha in saida.splitlines() if linha.strip()]


def mascara(linha: str) -> str:
    linha = linha.strip()
    return linha[:4] + "*" * max(len(linha) - 4, 0)


def main() -> int:
    raiz = Path(
        subprocess.run(
            ["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True, check=True
        ).stdout.strip()
    )
    problemas = 0
    for arquivo in arquivos_versionados(raiz):
        relativo = arquivo.relative_to(raiz).as_posix()
        if not arquivo.is_file():
            continue
        if arquivo.name in NOMES_SENSIVEIS:
            print(f"segredo: {relativo} versionado (deve ficar no .gitignore)")
            problemas += 1
            continue
        if relativo in PERMITIDOS:
            continue
        try:
            texto = arquivo.read_text(encoding="utf-8", errors="ignore")
        except OSError:
            continue
        for numero, linha in enumerate(texto.splitlines(), start=1):
            for padrao, rotulo in PADROES.items():
                if re.search(padrao, linha):
                    print(f"{rotulo}: {relativo}:{numero}: {mascara(linha)}")
                    problemas += 1
    print(f"{problemas} problema(s) encontrado(s).")
    return 1 if problemas else 0


if __name__ == "__main__":
    sys.exit(main())
