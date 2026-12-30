/**
 * True only for connections over localhost. The computer's own network address does not count: Windows gives
 * devices behind its shared networks (WSL, mobile hotspot) that same source address.
 */
export const isThisMachine=(remote?:string)=>/^(::1|(::ffff:)?127\.\d+\.\d+\.\d+)$/i.test(remote||'');
