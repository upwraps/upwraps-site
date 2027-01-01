Stockfish in Rooq
=================

Rooq runs Stockfish as a separate program: an unmodified build loaded in its own
Web Worker and spoken to over the UCI protocol. It is not part of Rooq's own code.

Program:   Stockfish.js 19.0.1, "lite single-threaded" flavour
           (Stockfish 19 compiled to WebAssembly by Nathan Rugg / Chess.com)
Licence:   GNU General Public License v3, full text in COPYING.txt
Files:     stockfish-19-lite-single.js, stockfish-19-lite-single.wasm
           exactly as published in the npm package stockfish@19.0.1 (bin/)
Network:   nn-61e7af4bb97d by Chris Bao (sscg13), built into the .wasm
           https://tests.stockfishchess.org/nns?network_name=nn-61e7af4bb97d

Source
------
Mirror of the tagged source:  stockfish.js-19.0.1-source.tar.gz (this folder)
Upstream tag:                 https://github.com/nmrugg/stockfish.js/tree/v19.0.1
Upstream tarball:             https://github.com/nmrugg/stockfish.js/archive/refs/tags/v19.0.1.tar.gz
Stockfish:                    https://github.com/official-stockfish/Stockfish

Build
-----
Inside the source tree, with emscripten 6.0.9 on PATH:

    node build.js --single-threaded --lite -f

(the package's "build-single-lite" script). The output is written to src/.

SHA-256 of the files served here
--------------------------------
ccb130d7ff29408531c47d859a49f91d59d4f482d05a53eb1a3231a4f624c91a  stockfish-19-lite-single.js
ee4f115bdb2d32cadf96cada104a05b5ec257d7ad6f57582190b49bc71f096de  stockfish-19-lite-single.wasm
a18aa8a871f5265014b110b3e07804ff3637899d2e189be6ded2b99e2c17a10e  stockfish.js-19.0.1-source.tar.gz
