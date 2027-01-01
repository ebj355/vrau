// O Windows reserva blocos de portas (Hyper-V, WSL, Docker) e recusa com EACCES. Aqui o Vrau passa para a próxima.
const RESERVAS = [8080, 3000, 18787, 28787, 0] // 0 = qualquer porta livre

const ehVrau = (porta) => fetch(`http://127.0.0.1:${porta}/saude`, { signal: AbortSignal.timeout(1500) }).then((r) => r.json()).then((x) => x.ok === true).catch(() => false)

export async function escutar(servidor, pedida, host, jaTemVrau = ehVrau) {
  let ultimo
  for (const porta of [pedida, ...RESERVAS]) {
    ultimo = await new Promise((resolve) => {
      const falhou = (e) => { servidor.off('listening', abriu); resolve(e) }
      const abriu = () => { servidor.off('error', falhou); resolve(null) }
      servidor.once('error', falhou); servidor.once('listening', abriu); servidor.porta = porta
      servidor.listen(porta, host)
    })
    if (!ultimo) return servidor.address().port
    if (!['EACCES', 'EADDRINUSE'].includes(ultimo.code)) throw ultimo
    if (ultimo.code === 'EADDRINUSE' && await jaTemVrau(porta)) throw new Error(`O Vrau já está aberto em http://localhost:${porta}. Feche a outra janela.`)
  }
  throw ultimo
}
