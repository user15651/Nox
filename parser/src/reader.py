"""
reader.py

Module responsable de la lecture des fichiers.
"""

from pathlib import Path


class LogReader:
    """
    Lit un fichier texte et renvoie son contenu.
    """

    def __init__(self, file_path):
        self.file_path = Path(file_path)

    def read(self):

        if not self.file_path.exists():
            raise FileNotFoundError(
                f"Fichier introuvable : {self.file_path}"
            )

        with self.file_path.open(
            "r",
            encoding="utf-8",
            errors="replace"
        ) as fichier:

            lignes = fichier.readlines()

        return [ligne.rstrip("\n") for ligne in lignes]