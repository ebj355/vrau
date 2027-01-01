import { useRouter, type Href } from 'expo-router'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { Cartao, Etiqueta, Grupo, Item } from '@/componentes/Base'
import { Link } from '@/componentes/Botao'
import { FotoPessoa, Nota } from '@/componentes/Empresa'
import { FolhaFoto } from '@/componentes/EscolherFoto'
import { Carrega } from '@/componentes/Estados'
import { Confirmar } from '@/componentes/Folha'
import { Icone } from '@/componentes/Icone'
import type { NomeIcone } from '@/componentes/icones'
import { Tela } from '@/componentes/Tela'
import { Apoio, Secao, T } from '@/componentes/Texto'
import { VERSAO } from '@/lib/ambiente'
import { enviarFoto } from '@/lib/arquivos'
import { usePro, useRanking, useSessao } from '@/lib/consultas'
import { sair } from '@/lib/login'
import { salvarPerfil } from '@/lib/perfil'
import { cor } from '@/tema'

export default function Perfil() {
  const router = useRouter(), q = useSessao(), r = useRanking().data, pro = usePro().data?.pro, [foto, setFoto] = useState(false), [saindo, setSaindo] = useState(false)
  const linha = (icone: NomeIcone, titulo: string, texto: string, rota: Href) => <Item icone={icone} titulo={titulo} texto={texto} onPress={() => router.push(rota)} />
  const atalho = (icone: NomeIcone, titulo: string, texto: string, ir: () => void, divisa = true) => <Pressable onPress={ir} accessibilityRole="button" style={{ flex: 1, alignItems: 'center', gap: 2, paddingVertical: 4, borderLeftWidth: divisa ? 1 : 0, borderLeftColor: cor.linha }}><Icone nome={icone} cor={cor.mata} /><T tam={14.5} peso={600}>{titulo}</T><Apoio tam={12}>{texto}</Apoio></Pressable>
  return (
    <Tela titulo="Perfil" voltar={false} atualizar={q.refetch}>
      <Carrega q={q}>{(s) => { const t = s.trabalhador; return (
        <View style={{ gap: 14 }}>
          {t && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 15 }}>
            <Pressable onPress={() => setFoto(true)} accessibilityRole="button" accessibilityLabel="Trocar minha foto"><FotoPessoa path={t.foto_path} nome={t.nome} tam={78} /><View style={{ position: 'absolute', right: -3, bottom: -3, width: 32, height: 32, borderRadius: 16, backgroundColor: cor.tinta, borderWidth: 2, borderColor: cor.nevoa, alignItems: 'center', justifyContent: 'center' }}><Icone nome="camera" tam={16} cor={cor.branco} /></View></Pressable>
            <View style={{ flex: 1, gap: 5 }}><T tam={23} peso={800} titulo>{t.nome}</T><View style={{ flexDirection: 'row', gap: 9, alignItems: 'center' }}><Nota n={t.nota} qtd={t.avaliacoes} tam={14.5} />{r && <Etiqueta texto={`Nível ${r.nivel}`} tom="verde" />}{pro && <Etiqueta texto="Pro" tom="ambar" />}</View></View>
          </View>}
          <Cartao style={{ flexDirection: 'row', gap: 0, paddingHorizontal: 4 }}>
            {atalho('grana', 'Ganhos', 'ver extrato', () => router.navigate('/ganhos'), false)}{atalho('agenda', 'Turnos', t?.turnos === 1 ? '1 feito' : `${t?.turnos ?? 0} feitos`, () => router.navigate('/turnos'))}{atalho('coracao', 'Favoritos', 'vagas e empresas', () => router.push('/conta/favoritos'))}
          </Cartao>
          <Secao>Trabalho</Secao>
          <Grupo>{linha('doc', 'Meu currículo', 'Enviado só quando a empresa pede', '/conta/curriculo')}{linha('escudo', 'Cadastro e documentos', 'RG, CNH e curso de motofrete', '/conta/documentos')}{linha('local', 'Endereço e raio', 'De onde buscar vagas', '/conta/endereco')}{linha('estrela', 'Vrau Pro', 'Taxa menor para quem trabalha bem', '/conta/pro')}{linha('trofeu', 'Nível e ranking', 'Seu progresso e as melhores empresas', '/conta/ranking')}</Grupo>
          <Secao>Minha conta</Secao>
          <Grupo>{linha('pessoa', 'Meus dados', 'Nome, celular e e-mail', '/conta/dados')}{linha('grana', 'Como eu recebo', 'Chave Pix', '/conta/pix')}{linha('sino', 'Notificações', 'Escolha o que quer receber', '/conta/notificacoes')}{linha('cadeado', 'Segurança', 'Biometria, contato de confiança e denúncia', '/conta/seguranca')}{linha('ajuste', 'Privacidade', 'Seus dados e exclusão da conta', '/conta/privacidade')}{linha('ajuda', 'Ajuda', 'Dúvidas e atendimento', '/conta/ajuda')}<Item icone="sair" titulo="Sair" onPress={() => setSaindo(true)} /></Grupo>
          <Apoio centro>Vrau {VERSAO}</Apoio>
          {!t && <Link titulo="Completar cadastro" onPress={() => router.push('/cadastro')} />}
          <FolhaFoto aberta={foto} fechar={() => setFoto(false)} titulo="Trocar minha foto" quadrada frontal lado={640} onFoto={async (f) => salvarPerfil({ foto_path: await enviarFoto('publico', s.usuario_id, 'foto', f) }, 'Foto trocada')} />
          <Confirmar aberta={saindo} fechar={() => setSaindo(false)} titulo="Sair da conta?" texto="Você deixa de receber avisos neste celular. Para voltar, é só entrar com seu e-mail." acao="Sair" onConfirma={sair} />
        </View>) }}</Carrega>
    </Tela>
  )
}
