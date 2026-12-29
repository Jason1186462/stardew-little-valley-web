import { ITEMS, MAX_BACKPACK_ITEMS, itemName } from "../game/data.js";
import { heldItem } from "../game/engine.js";
import { ItemGlyph } from "./ItemGlyph.jsx";

export function Hotbar({ game, onSelect }) {
  const selectedItem = heldItem(game);
  const selectedDefinition = ITEMS[selectedItem];

  return (
    <div className="hotbar-wrap">
      <div className="hotbar-caption" aria-live="polite">
        {selectedDefinition ? (
          <>
            <span
              className="hotbar-caption__swatch"
              style={{ background: selectedDefinition.tone }}
            />
            <span>
              <strong>{selectedDefinition.name}</strong>
              <small>{selectedDefinition.description}</small>
            </span>
          </>
        ) : (
          <span>
            <strong>空手</strong>
            <small>打开背包选择工具</small>
          </span>
        )}
      </div>

      <div className="hotbar" role="toolbar" aria-label="快捷物品栏">
        {Array.from({ length: MAX_BACKPACK_ITEMS }, (_, index) => {
          const entry = game.player.backpack[index];
          const selected = index === game.player.selectedSlot;
          return (
            <button
              key={index}
              type="button"
              className={`hotbar-slot ${selected ? "is-selected" : ""} ${
                entry ? "is-filled" : "is-empty"
              }`}
              onClick={() => entry && onSelect(index)}
              disabled={!entry}
              aria-label={
                entry
                  ? `${index + 1}号栏位：${itemName(entry.id)}，${entry.count}个`
                  : `${index + 1}号空栏位`
              }
              aria-pressed={selected}
              title={entry ? `${itemName(entry.id)} ×${entry.count}` : "空栏位"}
            >
              <span className="hotbar-slot__key">{index + 1}</span>
              {entry ? (
                <>
                  <ItemGlyph itemId={entry.id} size={32} />
                  {entry.count > 1 && (
                    <span className="hotbar-slot__count">×{entry.count}</span>
                  )}
                </>
              ) : (
                <span className="hotbar-slot__empty" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
