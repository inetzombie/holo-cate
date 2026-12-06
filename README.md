# $HOLO — Holographic Event-horizon Lattice Obfuscation

A satirical one-page concept site for **$HOLO**, a meme project in the orbit of the real Solana memecoin **$CATE** ([cate.meme](https://cate.meme)).

**This is a parody / concept. $HOLO is not a launched token. There is nothing to buy. This is not financial advice, and this site is not affiliated with cate.meme.**

## The joke (and the physics)

The lore dresses $CATE burns in real holography: AdS/CFT, the Almheiri–Dong–Harlow 2014 argument that bulk reconstruction behaves like a quantum error-correcting code, the 2015 HaPPY code (a pentagon tiling of the hyperbolic plane), Hayden–Preskill recovery, and fast scrambling. The “Cate Hole” is just Solana burns: the coins are gone, the record remains on the boundary (the chain). Tokenomics are a gag — one conceptual $HOLO per eight whole Cate burned, no mint authority.

The footnote is serious: none of this makes $CATE quantum-proof. Solana still signs with Ed25519.

## Live supply

The burned counter calls Solana RPC `getTokenSupply` on the real $CATE mint

`Ai66LHZG9MCzg1WKdawwqduVAXpNDUuV8M3uyq5ppump`

from the browser (`https://api.mainnet-beta.solana.com`, then a same-origin `/rpc` rewrite). If both fail, it falls back to the verified snapshot from 6 December 2026: supply 964,138,935 of an original 1,000,000,000.

## Local

Static files, no build step. Serve the directory with any static server, or open it on Vercel.

```bash
python3 -m http.server 8080
```

## License

MIT © 2026 der_zuhalter
