import { useRouter } from 'expo-router'
import { useMemo, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { dia, diaISO, type Periodo } from '@/contrato'
import { rpc } from '@/lib/api'
import { avisarErro } from '@/lib/aviso'
import { consultas, marcarLivre, useAgenda, useTrabalhador, useVagas } from '@/lib/consultas'
import { limparFiltros } from '@/lib/filtros'
import { cor, margem } from '@/tema'
import { Cartao, Etiqueta, Grupo, LinhaChave } from './Base'
import { Botao } from './Botao'
import { Carrega } from './Estados'
import { Apoio, T } from './Texto'

const PERIODOS: [Periodo, string, string][] = [['manha', 'Manhã', 'começa entre 5h e 12h'], ['tarde', 'Tarde', 'começa entre 12h e 17h'], ['noite', 'Noite', 'começa depois das 17h']]
const SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const semana = (iso: string) => SEMANA[new Date(iso + 'T12:00:00Z').getUTCDay()]

/** Dias livres e folgas. O que ficar desmarcado é folga. */
export function Agenda() {
  const router = useRouter(), q = useAgenda(), vagas = useVagas().data, t = useTrabalhador(), dias = useMemo(() => Array.from({ length: 21 }, (_, i) => diaISO(i)), []), [atual, setAtual] = useState(dias[0])
  const mudarSo = async (v: boolean) => { try { await rpc('trab_salvar_perfil', { p: { so_meus_horarios: v } }) } catch (e) { avisarErro(e) } await consultas.invalidateQueries({ queryKey: ['sessao'] }) }
  return (
    <Carrega q={q}>{(l) => (
      <View style={{ gap: 14 }}>
        <Apoio tam={14}>Marque quando você pode trabalhar. O que ficar desmarcado é folga.</Apoio>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -margem, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: margem }}>
          {dias.map((d) => { const on = d === atual, livre = l.some((x) => x.dia === d); return (
            <Pressable key={d} onPress={() => setAtual(d)} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${semana(d)} dia ${Number(d.slice(8))}${livre ? ', com horário livre' : ''}`} style={[e.dia, on && { backgroundColor: cor.tinta, borderColor: cor.tinta }]}>
              <T tam={12.5} peso={600} cor={on ? cor.branco : cor.texto2}>{semana(d)}</T><T tam={19} peso={800} cor={on ? cor.branco : cor.tinta}>{d.slice(8)}</T>
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: livre ? (on ? cor.ambar : cor.mata) : 'transparent' }} />
            </Pressable>) })}
        </ScrollView>
        {PERIODOS.map(([p, nome, faixa]) => {
          const on = l.some((x) => x.dia === atual && x.periodo === p), n = vagas?.filter((v) => v.periodo === p && dia(v.inicio).endsWith(`${atual.slice(8)}/${atual.slice(5, 7)}`)).length
          return (
            <Cartao key={p} marcado={on} rotulo={`${nome}, ${on ? 'disponível' : 'folga'}`} onPress={() => { marcarLivre(atual, p, !on).catch(avisarErro) }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><View><T tam={16.5} peso={700}>{nome}</T><Apoio>{faixa}</Apoio></View><Etiqueta texto={on ? 'Disponível' : 'Folga'} tom={on ? 'verde' : 'cinza'} /></View>
              {n != null && <Apoio>{n === 1 ? '1 vaga perto neste horário' : `${n} vagas perto neste horário`}</Apoio>}
            </Cartao>)
        })}
        <Grupo><LinhaChave titulo="No Início, só meus horários" texto="Esconde vagas nas suas folgas" ligada={t?.so_meus_horarios ?? false} onMuda={mudarSo} /></Grupo>
        <Botao titulo="Ver vagas nos meus horários" tipo="escuro" onPress={() => { limparFiltros({ livres: true }); router.push('/vagas') }} />
      </View>)}</Carrega>
  )
}
const e = StyleSheet.create({ dia: { width: 56, minHeight: 78, borderRadius: 16, borderWidth: 1, borderColor: cor.linha, backgroundColor: cor.branco, alignItems: 'center', justifyContent: 'center', gap: 2 } })
