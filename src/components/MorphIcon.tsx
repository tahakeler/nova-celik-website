// Full names, so the stylesheet build can find them.
const shape = { menu: 'morph-menu', play: 'morph-play', edit: 'morph-edit' };

type Props = { readonly kind: keyof typeof shape; readonly on: boolean };

/** One icon that bends into another: menu/close, play/pause, adjust/done. */
export default function MorphIcon({ kind, on }: Props) {
  return (
    <span aria-hidden className={`morph ${shape[kind]}`} data-on={on}>
      <i />
      <i />
      <i />
    </span>
  );
}
