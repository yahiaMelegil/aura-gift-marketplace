import type { Scene } from '../../../content/pageContent'
import { heroIcon, type HeroOccasion } from '../../../data/heroOccasions'
import { useI18n } from '../../../i18n/context'
import { delay } from '../../../lib/delay'

/**
 * Three hanging gift tags. One native radio group: arrow keys, focus and touch work without extra
 * code. The tag picture is only the paper; the icon and the text are real, and the whole tag is one
 * click area.
 */
export function OccasionPicker({
  scenes,
  selected,
  onSelect,
  onIntent,
}: {
  scenes: Scene[]
  selected: HeroOccasion
  onSelect: (occasion: HeroOccasion) => void
  /** Called on hover, focus or press, so the picture can load before the choice is made. */
  onIntent: (occasion: HeroOccasion) => void
}) {
  const { lang, t } = useI18n()

  return (
    <fieldset className="hero-picker">
      <legend className="sr-only">{t.hero.occasionLegend}</legend>
      <div className="hero-tags">
        {scenes.map((scene, index) => {
          const occasion = scene.slug
          const label = scene.label[lang]
          return (
            <label
              key={occasion}
              className="hero-tag hero-enter"
              style={delay(1000 + index * 110)}
              onPointerEnter={() => onIntent(occasion)}
              onPointerDown={() => onIntent(occasion)}
            >
              <input
                type="radio"
                name="hero-occasion"
                value={occasion}
                checked={selected === occasion}
                onChange={() => onSelect(occasion)}
                onFocus={() => onIntent(occasion)}
                className="hero-tag-input sr-only"
              />
              <span className="hero-tag-face">
                <span className="hero-tag-shadow" aria-hidden="true" />
                <span className="hero-tag-paper" aria-hidden="true" />
                <span className="hero-tag-paper hero-tag-paper-on" aria-hidden="true" />
                <span className="hero-tag-body">
                  <img
                    className="hero-tag-icon"
                    src={scene.icon?.url ?? heroIcon(occasion)}
                    alt=""
                    aria-hidden="true"
                    width={96}
                    height={96}
                    draggable={false}
                  />
                  <span className="hero-tag-label" data-text={label}>
                    {label}
                  </span>
                </span>
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
