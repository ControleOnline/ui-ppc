# Etiquetas do Mercado Livre (Flex e Full) na térmica de 80 mm — app-community#2164

A API só devolve a etiqueta em PDF (10×15 cm) ou ZPL2; nenhum sai direto numa térmica ESC/POS de
80 mm (576 pontos = 72 mm úteis a 203 dpi). O display de conferência converte o PDF no navegador:

1. pdf.js (`pdfjs-dist`, carregado sob demanda) desenha cada página com o dobro da largura do papel;
2. a margem branca é cortada (`cropGrayToContent`) — assim o conteúdo usa os 72 mm;
3. escala por média de área até 576 px, corte duro em 1 bit (sem dithering, que quebra barras finas);
4. imagem raster `GS v 0` em faixas de 128 linhas + avanço + corte, **um trabalho por etiqueta**;
5. o trabalho vai direto à impressora (se ligada a este aparelho) ou por `POST /print/raw` ao tablet.

No painel de impressão do display: *Imprimir em → Navegador (PDF)* mantém A4/rolo como antes; escolher
uma impressora envia a etiqueta como imagem de 80 mm.

## Legibilidade do código de barras e do QR

Medido com etiquetas **sintéticas** 100×150 mm (QR 38 mm + Code128 de 20 dígitos; não há etiqueta real
do ML no ambiente), decodificando com zxing-cpp o bitmap de 576 px **reconstruído do próprio fluxo
ESC/POS** gerado pelo código (pdf.js → ESC/POS → raster → decodificação):

| Etiqueta | Reduzir a página inteira (72%) | Com corte de margem (usado) |
| --- | --- | --- |
| Full, barra de 0,25 mm (2 pontos ZPL) | QR lê, **Code128 não lê** | QR e Code128 leem |
| Full, barra de 0,33 mm | QR e Code128 leem | QR e Code128 leem |
| Flex (só QR) | QR lê | QR lê |

Conclusão: a 72% sem cortar a margem o código de barras fino de 0,25 mm falha; cortando a margem
branca (escala ≈ 100%) todos leem. QR e Code128 são decodificados também com o bitmap bruto. Faltam
a leitura física: o ML exige que a etiqueta leia na coleta, e só o teste com a térmica e o leitor
reais confirma (térmicas de 203 dpi imprimem barras de 1 ponto = 0,125 mm; borrão de impressão e
papel afetam). Se uma etiqueta real vier com margem útil pequena (conteúdo ocupando os 100 mm) o
código de barras volta a 72% e pode não ler: nesse caso é preciso térmica de 100 mm (10×15 cm).
Texto: o PDF de teste usava Helvetica não embutida e o ambiente de teste (Node) não desenha essa
fonte; no navegador o pdf.js usa as fontes do sistema, e os PDFs do ML trazem fontes embutidas —
não verificado com PDF real.
