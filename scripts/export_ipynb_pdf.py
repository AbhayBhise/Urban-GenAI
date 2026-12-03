import os
import nbformat
from nbconvert import HTMLExporter
import win32com.client

DOCS_DIR = r"c:\Users\Disha Satpute\Downloads\genAI\Urban-GenAI\docs"
IPYNB_PATH = os.path.join(DOCS_DIR, "UrbanGen_AI_Colab_Notebook.ipynb")
HTML_PATH = os.path.join(DOCS_DIR, "UrbanGen_AI_Colab_Notebook.html")
PDF_PATH = os.path.join(DOCS_DIR, "UrbanGen_AI_Colab_Notebook.pdf")

with open(IPYNB_PATH, "r", encoding="utf-8") as f:
    nb = nbformat.read(f, as_version=4)

html_exporter = HTMLExporter()
html_exporter.template_name = "classic"
(body, resources) = html_exporter.from_notebook_node(nb)

with open(HTML_PATH, "w", encoding="utf-8") as f:
    f.write(body)
print("Exported HTML:", HTML_PATH)

word = win32com.client.Dispatch("Word.Application")
word.Visible = False
word.DisplayAlerts = 0
try:
    doc = word.Documents.Open(os.path.abspath(HTML_PATH))
    doc.ExportAsFixedFormat(os.path.abspath(PDF_PATH), 17)
    doc.Close(False)
    print("SUCCESS: Exported PDF:", PDF_PATH)
finally:
    word.Quit()
