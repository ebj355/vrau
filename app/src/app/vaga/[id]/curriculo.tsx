import { useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { quando } from '@/contrato'
import { Aviso, Cartao } from '@/componentes/Base'
import { Botao, Link } from '@/componentes/Botao'
import { Campo } from '@/componentes/Campo'
import { Carrega } from '@/componentes/Estados'
import { Tela } from '@/componentes/Tela'
import { Apoio, T } from '@/componentes/Texto'
import { useTrabalhador, useVaga } from '@/lib/consultas'
import { usePedir } from '@/lib/pedir'
import { cor } from '@/tema'

export default function EnviarCurriculo() {
  const { id } = useLocalSearchParams<{ id: string }>(), router = useRouter(), q = useVaga(id), t = useTrabalhador(), [recado, setRecado] = useState(''), pedir = usePedir({ id })
  const tem = Boolean(t && (t.resumo || t.experiencias))
  return (
    <Tela titulo="Enviar currículo" rodape={<Botao titulo="Enviar para análise" desligado={!tem || !q.data || !!q.data.impedimento} onPress={() => pedir(recado)} />}>
      <Carrega q={q}>{(v) => <Cartao><T tam={16.5} peso={700}>{v.categoria}</T><Apoio>{v.empresa} · {quando(v)}</Apoio></Cartao>}</Carrega>
      {tem && t ? (
        <Cartao style={{ gap: 10 }}>
          <T tam={16.5} peso={700} titulo>Currículo de {t.nome}</T>
          {([['Resumo', t.resumo], ['Cursos', t.cursos], ['Experiências', t.experiencias]] as const).filter(([, x]) => x).map(([n, x]) => <T key={n} cor={cor.texto2}><T peso={600}>{n}: </T>{x}</T>)}
          <Link titulo="Editar currículo" onPress={() => router.push('/conta/curriculo')} />
        </Cartao>
      ) : <><Aviso texto="Esta vaga pede currículo e o seu ainda está vazio." /><Botao titulo="Preencher meu currículo" tipo="claro" onPress={() => router.push('/conta/curriculo')} /></>}
      <Campo rotulo="Recado para a empresa (opcional)" valor={recado} onMuda={setRecado} linhas={3} maxLength={400} />
      <Apoio>Só esta empresa vê o currículo. Seu CPF, telefone e endereço não aparecem para ela.</Apoio>
    </Tela>
  )
}
