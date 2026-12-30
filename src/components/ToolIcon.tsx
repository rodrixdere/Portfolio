export default function ToolIcon({ id }: { id: string }) {
  return (
    <svg width="100%" height="100%" fill="currentColor" overflow="visible" aria-hidden="true">
      <use href={`/tools.svg#${id}`} />
    </svg>
  )
}
