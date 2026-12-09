import { Block } from '../../types'
export default function GraphBlock({ block }: { block: Block; readOnly: boolean }) { return <div>Gráfico {block.id}</div> }
