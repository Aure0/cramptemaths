# MathConcours — Compilation locale des sources LaTeX en PDF
# Usage :
#   make all        -> compile tous les fichiers .tex dans build/pdf/
#   make clean      -> supprime les fichiers auxiliaires

TEX_FILES := $(shell find capes agreg licence formulaires demonstrations oraux -name '*.tex' | sort)
PDF_FILES := $(patsubst %.tex,build/pdf/%.pdf,$(TEX_FILES))

.PHONY: all clean list

all: $(PDF_FILES)

build/pdf/%.pdf: %.tex preamble.tex
	@mkdir -p $(dir $@)
	pdflatex -interaction=nonstopmode -halt-on-error -output-directory=$(dir $@) $<
	pdflatex -interaction=nonstopmode -halt-on-error -output-directory=$(dir $@) $<

list:
	@echo "$(TEX_FILES)" | tr ' ' '\n'

clean:
	rm -rf build/
