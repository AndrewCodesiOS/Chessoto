import React, { useState } from 'react';
import type { InventoryEntry, ItemId } from '../game/types';
import { ITEMS } from '../game/rating';
import { ChessotoItemArt } from './ChessotoArt';

interface ShopModalProps {
  money: number;
  inventory: InventoryEntry[];
  onBuy: (itemId: ItemId) => void;
  onSell: (itemId: ItemId) => void;
  onClose: () => void;
}

const SHOP_STOCK: ItemId[] = [
  'blunder_juice',
  'tactics_book',
  'puzzle_book',
  'endgame_book',
  'white_bracelet',
  'black_bracelet',
];

export const ShopModal: React.FC<ShopModalProps> = ({
  money,
  inventory,
  onBuy,
  onSell,
  onClose,
}) => {
  const [mode, setMode] = useState<'buy' | 'sell'>('buy');

  const countOwned = (id: ItemId) => inventory.find((i) => i.itemId === id)?.quantity ?? 0;
  const sellableItems = inventory.filter((e) => e.quantity > 0 && ITEMS[e.itemId].sellPrice > 0);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-1.5 sm:p-2.5 overflow-hidden">
      <div className="w-full max-w-2xl max-h-[96dvh] rpg-parchment overflow-hidden flex flex-col">
        {/* Wooden Shop Sign Header */}
        <div className="flex items-center justify-between px-3.5 py-2 bg-[#462d1b] text-[#fff4d4] border-b-4 border-[#2b1a0e] shrink-0">
          <div className="font-display text-xs sm:text-sm">BARNABY&apos;S GENERAL STORE</div>
          <div className="flex items-center gap-3">
            <span className="font-mono-nums text-xl text-[#8ee395] font-bold">WALLET ${money}</span>
            <button
              onClick={onClose}
              className="rpg-btn px-2.5 py-0.5 font-display text-[11px] cursor-pointer"
            >
              EXIT
            </button>
          </div>
        </div>

        {/* Classic RPG Ledger Tabs */}
        <div className="px-4 pt-3 flex items-center gap-2 border-b-2 border-[#c9a66b] pb-3">
          <button
            onClick={() => setMode('buy')}
            className={`px-4 py-1.5 font-display text-xs cursor-pointer ${
              mode === 'buy' ? 'rpg-btn-primary' : 'rpg-btn'
            }`}
          >
            ▶ BUY GOODS
          </button>
          <button
            onClick={() => setMode('sell')}
            className={`px-4 py-1.5 font-display text-xs cursor-pointer ${
              mode === 'sell' ? 'rpg-btn-green' : 'rpg-btn'
            }`}
          >
            ▶ SELL ITEMS ({sellableItems.length})
          </button>
        </div>

        {/* Item Ledger */}
        <div className="p-4 space-y-2.5 max-h-[420px] overflow-y-auto">
          {mode === 'buy' &&
            SHOP_STOCK.map((itemId) => {
              const def = ITEMS[itemId];
              const owned = countOwned(itemId);
              const canAfford = money >= def.buyPrice;
              return (
                <div
                  key={itemId}
                  className="rpg-win95-inset p-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 shrink-0 border-2 border-[#2b3548] bg-[#f8f3e3] p-1 flex items-center justify-center">
                      <ChessotoItemArt itemId={itemId} className="w-full h-full" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-display text-xs text-[#24160b]">
                        {def.name.toUpperCase()}{' '}
                        <span className="font-mono-nums text-base text-[#6e5535] ml-1">
                          (BAG: {owned})
                        </span>
                      </div>
                      <p className="text-xs text-[#4f3920] mt-0.5">{def.shortDesc}</p>
                    </div>
                  </div>
                  <button
                    disabled={!canAfford}
                    onClick={() => onBuy(itemId)}
                    className="rpg-btn-primary px-3.5 py-2 font-display text-xs cursor-pointer whitespace-nowrap shrink-0"
                  >
                    BUY ${def.buyPrice}
                  </button>
                </div>
              );
            })}

          {mode === 'sell' &&
            (sellableItems.length === 0 ? (
              <div className="rpg-win95-inset p-6 text-center text-sm text-[#5e4e38]">
                No sellable items in your bag. Explore Route 1 to find hidden treasures like the Lucky Ring!
              </div>
            ) : (
              sellableItems.map((entry) => {
                const def = ITEMS[entry.itemId];
                return (
                  <div
                    key={entry.itemId}
                    className="rpg-win95-inset p-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 shrink-0 border-2 border-[#2b3548] bg-[#f8f3e3] p-1 flex items-center justify-center">
                        <ChessotoItemArt itemId={entry.itemId} className="w-full h-full" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-display text-xs text-[#24160b]">
                          {def.name.toUpperCase()} ×{entry.quantity}
                        </div>
                        <p className="text-xs text-[#4f3920] mt-0.5">{def.shortDesc}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => onSell(entry.itemId)}
                      className="rpg-btn-green px-3.5 py-2 font-display text-xs cursor-pointer whitespace-nowrap shrink-0"
                    >
                      SELL +${def.sellPrice}
                    </button>
                  </div>
                );
              })
            ))}
        </div>
      </div>
    </div>
  );
};
