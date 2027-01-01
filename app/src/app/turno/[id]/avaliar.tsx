import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { dia } from '@/contrato'
import { Pilula } from '@/componentes/Base'
import { Botao } from '@/componentes/Botao'
import { Campo } from '@/componentes/Campo'
import { Estrelas, LogoEmpresa } from '@/componentes/Empresa'
import { Carrega } from '@/componentes/Estados'
import { Tela, useVoltar } from '@/componentes/Tela'
import { Apoio, Secao, T } from '@/componentes/Texto'
import { rpc } from '@/lib/api'
import { avisar } from '@/lib/aviso'
import { atualizarTurnos, consultas, useTurno } from '@/lib/consultas'
import { alternar } from '@/lib/filtros'

const TAGS = ['Ambiente', 'Tratamento', 'Pontualidade', 'Instruções claras', 'Intervalo', 'Equipamentos']
const NOMES = ['', 'Muito ruim', 'Ruim', 'Regular', 'Bom', 'Ótimo']

export default function Avaliar() {
  const { id } = useLocalSearchParams<{ id: string }>(), voltar = useVoltar(), q = useTurno(id), [n, setN] = useState(0), [tags, setTags] = useState<string[]>([]), [txt, setTxt] = useState('')
  const enviar = async () => { await rpc('avaliar', { p_turno: id, p_lado: 'T', p_estrelas: n, p_tags: tags, p_comentario: txt }); void atualizarTurnos(); void consultas.invalidateQueries({ queryKey: ['empresa'] }); avisar('Obrigado pela avaliação'); voltar() }
  return (
    <Tela titulo="Avaliação" rodape={<Botao titulo="Enviar avaliação" desligado={!n} onPress={enviar} />}>
      <Carrega q={q}>{(t) => (
        <View style={{ gap: 16 }}>
          <View style={{ alignItems: 'center', gap: 6 }}><LogoEmpresa path={t.logo_path} nome={t.empresa} tam={76} /><T tam={24} peso={800} titulo centro>Como foi o turno?</T><Apoio tam={14}>{t.empresa} · {t.categoria}, {dia(t.inicio)}</Apoio></View>
          <Estrelas valor={n} onMuda={setN} /><T centro peso={600} style={{ minHeight: 21 }}>{NOMES[n]}</T>
          {n > 0 && <><Secao>{n > 3 ? 'O que foi bom?' : 'O que deu errado?'}</Secao><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{TAGS.map((x) => <Pilula key={x} texto={x} ligada={tags.includes(x)} onPress={() => setTags(alternar(tags, x))} />)}</View>
            <Campo rotulo="Comentário (opcional)" valor={txt} onMuda={setTxt} linhas={3} maxLength={500} ajuda="Seu primeiro nome aparece junto do comentário na página da empresa." /></>}
        </View>)}</Carrega>
    </Tela>
  )
}
