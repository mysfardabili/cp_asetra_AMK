import Asset from '../models/Asset.js';
import Repair from '../models/Repair.js';
import Mutation from '../models/Mutation.js';
import Calibration from '../models/Calibration.js';
import Request from '../models/Request.js';
import { Op } from 'sequelize';

const escapeCsv = (val) => {
  if (val == null) return '';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return '"' + str.replace(/"/g, '""') + '"';
  }
  return str;
};

export const getMonthlyReport = async (req, res) => {
  try {
    const now = new Date();
    const year = parseInt(req.query.year) || now.getFullYear();
    const month = parseInt(req.query.month) || (now.getMonth() + 1);

    const startDate = new Date(year, month - 1, 1).toISOString().split('T')[0];
    const endDate = new Date(year, month, 0).toISOString().split('T')[0];

    const totalAssets = await Asset.count();

    const assetsAdded = await Asset.count({
      where: { createdAt: { [Op.between]: [startDate, endDate + 'T23:59:59.999Z'] } }
    });

    const repairsThisMonth = await Repair.count({
      where: { date: { [Op.between]: [startDate, endDate] } }
    });

    const mutationsThisMonth = await Mutation.count({
      where: { date: { [Op.between]: [startDate, endDate] } }
    });

    const requestsThisMonth = await Request.count({
      where: { date: { [Op.between]: [startDate, endDate] } }
    });

    const pendingRepairs = await Repair.count({
      where: { status: { [Op.in]: ['Pending', 'Proses'] } }
    });

    const upcomingCalibrations = await Calibration.count({
      where: { status: 'Menunggu' }
    });

    const repairs = await Repair.findAll({
      where: { date: { [Op.between]: [startDate, endDate] } },
      include: [{ model: Asset, as: 'asset', attributes: ['name'] }],
      order: [['date', 'DESC']],
    });

    const mutations = await Mutation.findAll({
      where: { date: { [Op.between]: [startDate, endDate] } },
      include: [{ model: Asset, as: 'asset', attributes: ['name'] }],
      order: [['date', 'DESC']],
    });

    res.json({
      period: { year, month, monthName: new Date(year, month - 1).toLocaleString('id-ID', { month: 'long' }) },
      summary: {
        totalAssets,
        assetsAdded,
        repairsThisMonth,
        mutationsThisMonth,
        requestsThisMonth,
        pendingRepairs,
        upcomingCalibrations,
      },
      repairs: repairs.map(r => ({
        id: r.id,
        assetName: r.asset?.name || '-',
        date: r.date,
        status: r.status,
        reporterName: r.reporterName,
      })),
      mutations: mutations.map(m => ({
        id: m.id,
        assetName: m.asset?.name || '-',
        date: m.date,
        status: m.status,
        sourceLocation: m.sourceLocation,
        targetLocation: m.targetLocation,
      })),
    });
  } catch (error) {
    console.error('Report Error:', error);
    res.status(500).json({ message: 'Gagal mengambil laporan bulanan', error: error.message });
  }
};

export const exportMonthlyReportCSV = async (req, res) => {
  try {
    const now = new Date();
    const year = parseInt(req.query.year) || now.getFullYear();
    const month = parseInt(req.query.month) || (now.getMonth() + 1);
    const monthName = new Date(year, month - 1).toLocaleString('id-ID', { month: 'long' });

    const startDate = new Date(year, month - 1, 1).toISOString().split('T')[0];
    const endDate = new Date(year, month, 0).toISOString().split('T')[0];

    const totalAssets = await Asset.count();
    const assetsAdded = await Asset.count({
      where: { createdAt: { [Op.between]: [startDate, endDate + 'T23:59:59.999Z'] } }
    });
    const repairsThisMonth = await Repair.count({
      where: { date: { [Op.between]: [startDate, endDate] } }
    });
    const mutationsThisMonth = await Mutation.count({
      where: { date: { [Op.between]: [startDate, endDate] } }
    });
    const requestsThisMonth = await Request.count({
      where: { date: { [Op.between]: [startDate, endDate] } }
    });

    const repairs = await Repair.findAll({
      where: { date: { [Op.between]: [startDate, endDate] } },
      include: [{ model: Asset, as: 'asset', attributes: ['name'] }],
      order: [['date', 'DESC']],
    });

    const mutations = await Mutation.findAll({
      where: { date: { [Op.between]: [startDate, endDate] } },
      include: [{ model: Asset, as: 'asset', attributes: ['name'] }],
      order: [['date', 'DESC']],
    });

    const lines = [];
    lines.push(`Laporan Bulanan - ${monthName} ${year}`);
    lines.push('');
    lines.push('Ringkasan');
    lines.push(`Total Aset,${totalAssets}`);
    lines.push(`Aset Baru,${assetsAdded}`);
    lines.push(`Perbaikan,${repairsThisMonth}`);
    lines.push(`Mutasi,${mutationsThisMonth}`);
    lines.push(`Pengajuan,${requestsThisMonth}`);
    lines.push('');
    lines.push('Daftar Perbaikan');
    lines.push('Aset,Tanggal,Pelapor,Status');
    for (const r of repairs) {
      lines.push([r.asset?.name || '-', r.date, r.reporterName, r.status].map(escapeCsv).join(','));
    }
    lines.push('');
    lines.push('Daftar Mutasi');
    lines.push('Aset,Tanggal,Dari,Ke,Status');
    for (const m of mutations) {
      lines.push([m.asset?.name || '-', m.date, m.sourceLocation, m.targetLocation, m.status].map(escapeCsv).join(','));
    }

    const csv = lines.join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="laporan-${monthName.toLowerCase()}-${year}.csv"`);
    res.send('\uFEFF' + csv);
  } catch (error) {
    console.error('Export CSV Error:', error);
    res.status(500).json({ message: 'Gagal mengekspor laporan', error: error.message });
  }
};
