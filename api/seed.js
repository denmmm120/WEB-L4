import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const out = resolve(dirname(fileURLToPath(import.meta.url)), 'db.json');

const COINS = [
  ['btc', 'Bitcoin', 'BTC', 'layer-1', 64250, 2.45, 32.4e9, 1.26e12, true, 'The first decentralized cryptocurrency, secured by a proof-of-work network.'],
  ['eth', 'Ethereum', 'ETH', 'layer-1', 3480.2, 1.8, 15.1e9, 418.2e9, true, 'A programmable blockchain for smart contracts and decentralized applications.'],
  ['bnb', 'BNB', 'BNB', 'layer-1', 586.4, -0.62, 1.7e9, 86.5e9, false, 'Native coin of the BNB Chain ecosystem, used for fees and staking.'],
  ['sol', 'Solana', 'SOL', 'layer-1', 148.5, -3.15, 2.9e9, 68.7e9, true, 'A high-throughput layer-1 network with low transaction fees.'],
  ['xrp', 'XRP', 'XRP', 'layer-1', 0.58, 4.12, 1.4e9, 32.1e9, false, 'A ledger focused on fast and cheap cross-border payments.'],
  ['ada', 'Cardano', 'ADA', 'layer-1', 0.46, -1.08, 412e6, 16.2e9, false, 'A proof-of-stake blockchain built on peer-reviewed research.'],
  ['avax', 'Avalanche', 'AVAX', 'layer-1', 35.7, 5.34, 588e6, 14e9, false, 'A platform of interoperable subnets with near-instant finality.'],
  ['trx', 'TRON', 'TRX', 'layer-1', 0.12, 0.27, 318e6, 10.6e9, false, 'A network popular for stablecoin transfers and entertainment dApps.'],
  ['dot', 'Polkadot', 'DOT', 'layer-1', 7.12, -2.37, 236e6, 9.8e9, false, 'A multichain protocol connecting specialized parachains.'],
  ['near', 'NEAR Protocol', 'NEAR', 'layer-1', 6.84, 7.91, 498e6, 7.3e9, false, 'A sharded, developer-friendly proof-of-stake blockchain.'],
  ['atom', 'Cosmos', 'ATOM', 'layer-1', 8.95, -0.44, 172e6, 3.5e9, false, 'The internet of blockchains, linked through the IBC protocol.'],
  ['apt', 'Aptos', 'APT', 'layer-1', 9.31, 3.06, 205e6, 3.9e9, false, 'A layer-1 network using the Move language for safe smart contracts.'],
  ['link', 'Chainlink', 'LINK', 'defi', 14.62, 1.12, 389e6, 8.6e9, false, 'A decentralized oracle network that brings real-world data on-chain.'],
  ['uni', 'Uniswap', 'UNI', 'defi', 9.84, 0.92, 214.6e6, 5.9e9, true, 'The largest decentralized exchange protocol on Ethereum.'],
  ['aave', 'Aave', 'AAVE', 'defi', 92.4, -4.21, 168e6, 1.37e9, false, 'A non-custodial liquidity protocol for lending and borrowing.'],
  ['mkr', 'Maker', 'MKR', 'defi', 2385, 2.88, 96e6, 2.2e9, false, 'The governance token of the protocol behind the DAI stablecoin.'],
  ['ldo', 'Lido DAO', 'LDO', 'defi', 1.94, -5.63, 121e6, 1.73e9, false, 'Liquid staking for Ethereum and other proof-of-stake networks.'],
  ['crv', 'Curve DAO', 'CRV', 'defi', 0.39, 6.47, 88e6, 480e6, false, 'An exchange optimized for swaps between similar assets.'],
  ['comp', 'Compound', 'COMP', 'defi', 52.3, -1.76, 41e6, 435e6, false, 'An algorithmic money market protocol on Ethereum.'],
  ['snx', 'Synthetix', 'SNX', 'defi', 2.21, 0.58, 37e6, 728e6, false, 'A protocol for issuing synthetic assets and derivatives.'],
  ['mana', 'Decentraland', 'MANA', 'nft', 0.47, -1.24, 58.3e6, 903.5e6, true, 'A virtual world owned by its users, with LAND sold as NFTs.'],
  ['sand', 'The Sandbox', 'SAND', 'nft', 0.43, 2.19, 74e6, 1.02e9, false, 'A metaverse where players build and monetize voxel experiences.'],
  ['axs', 'Axie Infinity', 'AXS', 'nft', 7.05, -2.94, 39e6, 1.04e9, false, 'A play-to-earn game universe of collectible NFT creatures.'],
  ['ape', 'ApeCoin', 'APE', 'nft', 1.12, 9.48, 112e6, 690e6, false, 'The ecosystem token of the Bored Ape Yacht Club community.'],
  ['imx', 'Immutable', 'IMX', 'nft', 1.98, -0.85, 51e6, 3.1e9, false, 'A layer-2 for gaming NFTs with zero gas fees for players.'],
  ['flow', 'Flow', 'FLOW', 'nft', 0.71, 1.37, 29e6, 1.08e9, false, 'A blockchain designed for consumer apps and digital collectibles.'],
];

function random(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const round = (value) => {
  const digits = value >= 1000 ? 2 : value >= 1 ? 3 : 5;
  return Number(value.toFixed(digits));
};

function series(rand, start, end, points, volatility) {
  const walk = [0];
  for (let i = 1; i < points; i += 1) {
    walk.push(walk[i - 1] + (rand() - 0.5) * volatility);
  }
  const drift = walk[points - 1];
  return walk.map((w, i) => {
    const t = i / (points - 1);
    const base = start + (end - start) * t;
    return round(base * (1 + w - drift * t));
  });
}

const assets = COINS.map(([id, name, symbol, category, price, change24h, volume24h, marketCap, hasLogo, description], index) => {
  const rand = random(index + 7);
  const open = price / (1 + change24h / 100);
  const history = {
    '1D': series(rand, open, price, 24, 0.012),
    '1W': series(rand, price * (0.9 + rand() * 0.2), price, 28, 0.03),
    '1M': series(rand, price * (0.8 + rand() * 0.4), price, 30, 0.05),
    '1Y': series(rand, price * (0.45 + rand() * 0.6), price, 26, 0.12),
    ALL: series(rand, price * 0.05, price, 30, 0.25),
  };
  const day = history['1D'];
  return {
    id,
    rank: index + 1,
    name,
    symbol,
    search: `${name} ${symbol}`.toLowerCase(),
    category,
    logo: hasLogo ? id : null,
    description,
    price,
    change24h,
    volume24h,
    marketCap,
    high24h: Math.max(...day),
    low24h: Math.min(...day),
    ath: round(Math.max(...Object.values(history).flat()) * (1.04 + rand() * 0.3)),
    history,
  };
}).sort((a, b) => b.marketCap - a.marketCap)
  .map((asset, index) => ({ ...asset, rank: index + 1 }));

const transactions = [
  [1, 'btc', 'buy', 0.15, 51200, '2026-03-14T10:05:00', 'Binance', 'First Bitcoin purchase'],
  [2, 'eth', 'buy', 2.5, 2950, '2026-04-02T18:40:00', 'Coinbase', ''],
  [3, 'sol', 'buy', 30, 121.4, '2026-05-20T09:12:00', 'Phantom', 'DCA plan'],
  [4, 'uni', 'buy', 120, 8.15, '2026-06-11T16:22:00', 'MetaMask', ''],
  [5, 'mana', 'buy', 900, 0.52, '2026-07-03T12:00:00', 'Binance', 'Metaverse bet'],
  [6, 'link', 'buy', 45, 13.2, '2026-08-19T08:45:00', 'Kraken', ''],
  [7, 'btc', 'sell', 0.1, 64250, '2026-09-18T15:30:00', 'Binance', 'Took some profit'],
  [8, 'btc', 'buy', 0.02, 64250, '2026-09-24T11:10:00', 'Binance', ''],
  [9, 'sol', 'buy', 12.5, 142.6, '2026-10-07T20:06:00', 'Phantom', ''],
  [10, 'eth', 'sell', 1.2, 3480, '2026-11-28T09:02:00', 'Coinbase', 'Rebalancing'],
  [11, 'avax', 'buy', 40, 31.9, '2026-12-01T13:47:00', 'Kraken', ''],
  [12, 'btc', 'buy', 0.05, 64250, '2026-12-03T14:32:00', 'Binance', 'Weekly DCA'],
].map(([id, assetId, type, amount, price, date, wallet, note]) => ({ id, assetId, type, amount, price, date, wallet, note }));

const watchlist = [
  { id: 1, assetId: 'btc' },
  { id: 2, assetId: 'eth' },
  { id: 3, assetId: 'sol' },
];

const db = { t1_assets: assets, t1_transactions: transactions, t1_watchlist: watchlist };
writeFileSync(out, `${JSON.stringify(db, null, 2)}\n`);
console.log(`Wrote ${assets.length} assets, ${transactions.length} transactions, ${watchlist.length} watchlist items to ${out}`);
