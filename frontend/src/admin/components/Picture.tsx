import type { MediaImage } from '../api/types'
import { t } from '../i18n'
import type { PictureSpec } from '../resources/content'
import { ImageUpload } from './ImageUpload'
import { useRefusal } from './refusalContext'

/** One picture of a section, an item or a scene, as its description says. */
export function Picture({
  spec,
  image,
  onUpload,
  onRemove,
}: {
  spec: PictureSpec
  image: MediaImage | null
  onUpload: (file: File, progress: (percent: number) => void) => Promise<unknown>
  onRemove: (image: MediaImage) => Promise<unknown>
}) {
  const refuse = useRefusal()
  const size = `${spec.min[0]}×${spec.min[1]}`
  return (
    <div className="flex flex-col">
      <ImageUpload
        label={spec.label}
        hint={spec.cutOut ? t.content.cutOut(size) : t.builder.hint(size)}
        types={
          spec.cutOut ? ['image/png', 'image/webp'] : ['image/png', 'image/webp', 'image/jpeg']
        }
        typeError={spec.cutOut ? t.upload.type : t.builder.type}
        image={image}
        fallback={spec.builtIn}
        onRefused={refuse}
        onUpload={onUpload}
        onRemove={onRemove}
      />
      {spec.hint && <p className="mt-2 text-xs text-muted-foreground">{spec.hint}</p>}
    </div>
  )
}
