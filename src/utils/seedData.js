import {
  collection, getDocs, addDoc, serverTimestamp, Timestamp,
} from 'firebase/firestore'
import { db } from '../firebase/config'

function daysFromNow(days) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return Timestamp.fromDate(d)
}

export async function seedInitialData(userId) {
  try {
    const prodRef = collection(db, 'users', userId, 'produtos')
    const snap = await getDocs(prodRef)
    if (!snap.empty) return // Já tem dados — não re-seed

    const produtos = [
      {
        nome: 'Vitamina C 20%',
        descricao: 'Ácido ascórbico estabilizado — Injetável estéril',
        fabricante: 'Pharma Labs',
        unidade: 'ml',
        precoCusto: 18.50,
        precoVenda: 45.00,
        categoria: 'facial',
        estoqueMinimo: 10,
        createdAt: serverTimestamp(),
      },
      {
        nome: 'Ácido Hialurônico 1%',
        descricao: 'Hialuronato de sódio reticulado',
        fabricante: 'Dermavita',
        unidade: 'ml',
        precoCusto: 35.00,
        precoVenda: 90.00,
        categoria: 'facial',
        estoqueMinimo: 5,
        createdAt: serverTimestamp(),
      },
      {
        nome: 'Arginina Capilar 5%',
        descricao: 'Aminoácido para tratamento capilar',
        fabricante: 'CapilarPro',
        unidade: 'ml',
        precoCusto: 12.00,
        precoVenda: 30.00,
        categoria: 'capilar',
        estoqueMinimo: 20,
        createdAt: serverTimestamp(),
      },
      {
        nome: 'Cafeína 3% + Carnitina',
        descricao: 'Solução redutora corporal lipolítica',
        fabricante: 'BodyClinic',
        unidade: 'ml',
        precoCusto: 22.00,
        precoVenda: 55.00,
        categoria: 'corporal',
        estoqueMinimo: 15,
        createdAt: serverTimestamp(),
      },
      {
        nome: 'DMAE 3%',
        descricao: 'Dimetilaminoetanol — lifting facial não cirúrgico',
        fabricante: 'Pharma Labs',
        unidade: 'ml',
        precoCusto: 28.00,
        precoVenda: 70.00,
        categoria: 'facial',
        estoqueMinimo: 8,
        createdAt: serverTimestamp(),
      },
    ]

    const prodIds = []
    for (const p of produtos) {
      const ref = await addDoc(prodRef, p)
      prodIds.push(ref.id)
    }

    const [vitCId, ahId, argId, cafId, dmaeId] = prodIds
    const lotesRef = (uid) => collection(db, 'users', userId, 'lotes')

    const lotes = [
      // Vitamina C — 2 lotes ativos + 1 esgotado
      {
        produtoId: vitCId, codigoLote: 'LOT-VIT-2024-001',
        dataEntrada: daysFromNow(-90), dataValidade: daysFromNow(90),
        quantidadeInicial: 50, quantidadeAtual: 18,
        fornecedor: 'Distribuidora Alpha', status: 'ativo', createdAt: serverTimestamp(),
      },
      {
        produtoId: vitCId, codigoLote: 'LOT-VIT-2024-002',
        dataEntrada: daysFromNow(-30), dataValidade: daysFromNow(25),
        quantidadeInicial: 30, quantidadeAtual: 8,
        fornecedor: 'Distribuidora Alpha', status: 'ativo', createdAt: serverTimestamp(),
      },
      {
        produtoId: vitCId, codigoLote: 'LOT-VIT-2023-010',
        dataEntrada: daysFromNow(-200), dataValidade: daysFromNow(-10),
        quantidadeInicial: 40, quantidadeAtual: 0,
        fornecedor: 'Distribuidora Alpha', status: 'esgotado',
        esgotadoAt: daysFromNow(-15), createdAt: serverTimestamp(),
      },
      // Ácido Hialurônico — 1 ativo + 1 esgotado
      {
        produtoId: ahId, codigoLote: 'LOT-AH-2024-001',
        dataEntrada: daysFromNow(-60), dataValidade: daysFromNow(180),
        quantidadeInicial: 20, quantidadeAtual: 6,
        fornecedor: 'Dermavita Distribuição', status: 'ativo', createdAt: serverTimestamp(),
      },
      {
        produtoId: ahId, codigoLote: 'LOT-AH-2023-005',
        dataEntrada: daysFromNow(-365), dataValidade: daysFromNow(-30),
        quantidadeInicial: 15, quantidadeAtual: 0,
        fornecedor: 'Dermavita Distribuição', status: 'esgotado',
        esgotadoAt: daysFromNow(-40), createdAt: serverTimestamp(),
      },
      // Arginina Capilar — 2 lotes ativos
      {
        produtoId: argId, codigoLote: 'LOT-ARG-2024-001',
        dataEntrada: daysFromNow(-45), dataValidade: daysFromNow(120),
        quantidadeInicial: 100, quantidadeAtual: 55,
        fornecedor: 'CapilarPro Dist.', status: 'ativo', createdAt: serverTimestamp(),
      },
      {
        produtoId: argId, codigoLote: 'LOT-ARG-2024-002',
        dataEntrada: daysFromNow(-10), dataValidade: daysFromNow(200),
        quantidadeInicial: 80, quantidadeAtual: 80,
        fornecedor: 'CapilarPro Dist.', status: 'ativo', createdAt: serverTimestamp(),
      },
      // Cafeína — 1 ativo + 1 esgotado
      {
        produtoId: cafId, codigoLote: 'LOT-CAF-2024-001',
        dataEntrada: daysFromNow(-20), dataValidade: daysFromNow(150),
        quantidadeInicial: 60, quantidadeAtual: 42,
        fornecedor: 'BodyClinic Supply', status: 'ativo', createdAt: serverTimestamp(),
      },
      {
        produtoId: cafId, codigoLote: 'LOT-CAF-2023-008',
        dataEntrada: daysFromNow(-180), dataValidade: daysFromNow(-60),
        quantidadeInicial: 50, quantidadeAtual: 0,
        fornecedor: 'BodyClinic Supply', status: 'esgotado',
        esgotadoAt: daysFromNow(-62), createdAt: serverTimestamp(),
      },
      // DMAE — 1 ativo
      {
        produtoId: dmaeId, codigoLote: 'LOT-DM-2024-001',
        dataEntrada: daysFromNow(-15), dataValidade: daysFromNow(210),
        quantidadeInicial: 25, quantidadeAtual: 3,
        fornecedor: 'Distribuidora Alpha', status: 'ativo', createdAt: serverTimestamp(),
      },
    ]

    const loteRef  = collection(db, 'users', userId, 'lotes')
    const loteIds  = []
    for (const l of lotes) {
      const ref = await addDoc(loteRef, l)
      loteIds.push(ref.id)
    }

    const movRef = collection(db, 'users', userId, 'movimentacoes')
    const venRef = collection(db, 'users', userId, 'vendas')

    // Algumas movimentações de exemplo
    const movs = [
      { produtoId: vitCId, loteId: loteIds[0], tipo: 'entrada', quantidade: 50, observacao: 'Entrada inicial', createdAt: daysFromNow(-90) },
      { produtoId: vitCId, loteId: loteIds[0], tipo: 'saida',   quantidade: 32, observacao: 'Consumo mensal',  createdAt: daysFromNow(-40) },
      { produtoId: ahId,   loteId: loteIds[3], tipo: 'entrada', quantidade: 20, observacao: 'Entrada inicial', createdAt: daysFromNow(-60) },
      { produtoId: ahId,   loteId: loteIds[3], tipo: 'saida',   quantidade: 14, observacao: 'Procedimentos',   createdAt: daysFromNow(-20) },
      { produtoId: cafId,  loteId: loteIds[7], tipo: 'entrada', quantidade: 60, observacao: 'Entrada inicial', createdAt: daysFromNow(-20) },
      { produtoId: cafId,  loteId: loteIds[7], tipo: 'saida',   quantidade: 18, observacao: 'Consumo',         createdAt: daysFromNow(-5) },
    ]
    for (const m of movs) await addDoc(movRef, m)

    // Algumas vendas de exemplo
    const vendas = [
      { produtoId: vitCId, loteId: loteIds[0], quantidade: 10, precoUnitario: 45, cliente: 'Maria Silva',    createdAt: daysFromNow(-20) },
      { produtoId: vitCId, loteId: loteIds[0], quantidade: 5,  precoUnitario: 45, cliente: 'Ana Costa',      createdAt: daysFromNow(-10) },
      { produtoId: ahId,   loteId: loteIds[3], quantidade: 3,  precoUnitario: 90, cliente: 'Carla Souza',    createdAt: daysFromNow(-15) },
      { produtoId: cafId,  loteId: loteIds[7], quantidade: 8,  precoUnitario: 55, cliente: 'Juliana Pereira', createdAt: daysFromNow(-7) },
      { produtoId: argId,  loteId: loteIds[5], quantidade: 12, precoUnitario: 30, cliente: 'Patrícia Lima',  createdAt: daysFromNow(-3) },
    ]
    for (const v of vendas) await addDoc(venRef, v)

  } catch (err) {
    console.error('Seed error:', err)
  }
}
