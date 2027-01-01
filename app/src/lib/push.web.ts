// No navegador não há notificação push: os avisos aparecem no sino.
export const pushDisponivel = () => false
export const situacaoPush = async (): Promise<'indisponivel' | 'ligado' | 'perguntar' | 'bloqueado'> => 'indisponivel'
export const ligarPush = async (_pedir: boolean): Promise<boolean> => false
export const desligarPush = async (): Promise<void> => undefined
export const ouvirToques = (_abrir: (destino: string, id: string) => void) => () => undefined
