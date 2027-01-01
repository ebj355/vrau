import { useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { quando, reais, ROTULO_DOC, ROTULO_TURNO, type VagaDetalhe } from '@/contrato'
import { Aviso, Cartao, Etiqueta } from '@/componentes/Base'
import { Botao } from '@/componentes/Botao'
import { LogoEmpresa, Nota } from '@/componentes/Empresa'
import { Carrega } from '@/componentes/Estados'
import { Confirmar } from '@/componentes/Folha'
import { Icone } from '@/componentes/Icone'
import { Mapa } from '@/componentes/Mapa'
import { Tela } from '@/componentes/Tela'
import { Apoio, T } from '@/componentes/Texto'
import { Dados, Ilustra, Pagamento } from '@/componentes/Vaga'
import { Coracao } from '@/componentes/VagaLinha'
import { avisarErro } from '@/lib/aviso'
import { favoritar, useOnde, useSessao, useVaga } from '@/lib/consultas'
import { usePedir } from '@/lib/pedir'
import { cor } from '@/tema'

export default function Vaga() {
  const { id } = useLocalSearchParams<{ id: string }>(), q = useVaga(id), v = q.data
  return (
    <Tela titulo="Detalhe da vaga" atualizar={q.refetch} rodape={v && <Acoes v={v} />}
      direita={v && <Coracao ligado={v.favorita} rotulo={v.favorita ? 'Tirar dos favoritos' : 'Salvar nos favoritos'} onPress={() => { favoritar('vaga', id, !v.favorita).catch(avisarErro) }} />}>
      <Carrega q={q}>{(x) => <Corpo v={x} />}</Carrega>
    </Tela>
  )
}

function Corpo({ v }: { v: VagaDetalhe }) {
  const router = useRouter(), { ponto } = useOnde()
  return (
    <View style={{ gap: 14 }}>
      <View style={{ alignItems: 'center', gap: 3 }}>
        <Ilustra categoria={v.categoria_id} />
        <T tam={20} peso={700} titulo centro>{v.categoria}</T>
        <T tam={42} peso={800} style={{ letterSpacing: -1 }}>{reais(v.liquido)}</T>
        <Apoio tam={14}>você recebe · {reais(v.liquido_hora)} por hora</Apoio>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginTop: 6 }}>
          {v.banner && <Etiqueta texto="Patrocinado" tom="ambar" />}
          <Etiqueta texto={v.pede_curriculo ? 'Pede currículo' : v.modo === 'imediata' ? 'Confirma na hora' : 'A empresa aprova'} tom={v.pede_curriculo ? 'azul' : 'verde'} />
          <Etiqueta texto={v.total - v.ocupadas === 1 ? '1 lugar' : `${Math.max(0, v.total - v.ocupadas)} lugares`} />
        </View>
      </View>
      <Pressable onPress={() => router.push(`/empresa/${v.empresa_id}`)} accessibilityRole="button" accessibilityLabel={`${v.empresa}, ver empresa`}>
        <Cartao style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <LogoEmpresa path={v.logo_path} nome={v.empresa} />
          <View style={{ flex: 1, gap: 2 }}><T tam={16.5} peso={700}>{v.empresa}</T><View style={{ flexDirection: 'row', gap: 6 }}><Nota n={v.empresa_nota} qtd={v.empresa_avaliacoes} /><Apoio>· ver empresa</Apoio></View>{v.ja_trabalhou && <T tam={13} peso={600} cor={cor.mataEscura}>Você já trabalhou aqui</T>}</View>
          <Icone nome="seta" tam={20} cor={cor.texto2} />
        </Cartao>
      </Pressable>
      <Pagamento v={v} />
      <Dados v={v} />
      <View style={{ height: 170, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: cor.linha }}><Mapa dados={{ modo: 'local', centro: { lat: v.lat, lng: v.lng }, eu: ponto }} /></View>
      <Cartao>
        <T tam={16.5} peso={700} titulo>Requisitos</T>
        <T cor={cor.texto2}>{v.requisitos || 'A empresa não pediu nada específico.'}</T>
        {v.idade_min > 18 && <T cor={cor.texto2}>Idade mínima: {v.idade_min} anos.</T>}
        {v.exige_docs.length > 0 && <T cor={cor.texto2}>Documentos: {v.exige_docs.map((d) => ROTULO_DOC[d] ?? d).join(', ')}.</T>}
        <T tam={16.5} peso={700} titulo style={{ marginTop: 6 }}>Equipamentos</T>
        <T cor={cor.texto2}>{v.equipamentos || 'Combine com a empresa.'}</T>
      </Cartao>
      {v.pede_curriculo && <Aviso tipo="info" texto="Esta empresa analisa o currículo antes. Você só fica com a vaga depois da aprovação." />}
    </View>
  )
}

function Acoes({ v }: { v: VagaDetalhe }) {
  const router = useRouter(), [aberta, setAberta] = useState(false), pedir = usePedir(v), sit = useSessao().data?.trabalhador?.situacao
  if (v.meu_turno) return <Botao tipo="suave" titulo={`${ROTULO_TURNO[v.meu_turno.situacao]} · ver turno`} onPress={() => router.push(`/turno/${v.meu_turno!.id}`)} />
  if (v.impedimento) return (
    <>
      <Aviso texto={v.impedimento} />
      {!sit || sit !== 'aprovado' ? <Botao titulo="Ver meu cadastro" tipo="claro" onPress={() => router.push(!sit || sit === 'incompleto' ? '/cadastro' : '/cadastro/status')} />
        : v.exige_docs.length > 0 && v.impedimento.includes('documentos') && <Botao titulo="Enviar documentos" tipo="claro" onPress={() => router.push('/conta/documentos')} />}
    </>
  )
  return (
    <>
      <Botao titulo={v.pede_curriculo ? 'Enviar currículo' : `Pedir vaga · você recebe ${reais(v.liquido)}`} onPress={() => (v.pede_curriculo ? router.push(`/vaga/${v.id}/curriculo`) : setAberta(true))} />
      <Confirmar aberta={aberta} fechar={() => setAberta(false)} titulo="Pedir esta vaga?" acao={v.modo === 'imediata' ? 'Confirmar e garantir a vaga' : 'Confirmar pedido'} onConfirma={() => pedir('')}>
        <View style={{ gap: 3 }}><T peso={600}>{v.categoria} · {v.empresa}</T><T cor={cor.texto2}>{quando(v)}</T><T cor={cor.texto2}>{v.endereco}, {v.bairro}</T></View>
        <View style={{ backgroundColor: cor.nevoa, borderRadius: 16, padding: 14, alignItems: 'center' }}><Apoio>Você recebe</Apoio><T tam={34} peso={800}>{reais(v.liquido)}</T></View>
        <Apoio tam={14}>{v.modo === 'imediata' ? 'A vaga é confirmada na hora. Se não puder ir, cancele com antecedência.' : 'A empresa vai responder ao seu pedido. Avisamos você aqui no app.'}</Apoio>
      </Confirmar>
    </>
  )
}
