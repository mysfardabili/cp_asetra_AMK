// CRUD aset
import Asset from '../models/Asset.js';
import Room from '../models/Room.js';
import Repair from '../models/Repair.js';
import Calibration from '../models/Calibration.js';
import Mutation from '../models/Mutation.js';
import { Op } from 'sequelize';
import { logActivity } from '../middleware/auditLogger.js';
import { uploadFileToCloudinary } from '../services/cloudinaryService.js';

// @desc    Get all assets (with search and filters)
// @route   GET /api/assets
// @access  Private
export const getAssets = async (req, res) => {
  const { search, category, condition, status } = req.query;

  const whereClause = {};

  if (search) {
    whereClause[Op.or] = [
      { id: { [Op.like]: `%${search}%` } },
      { name: { [Op.like]: `%${search}%` } },
      { serialNumber: { [Op.like]: `%${search}%` } },
    ];
  }

  try {
    const whereClause = {};

    if (search) {
      whereClause.name = { [Op.iLike]: `%${search}%` };
    }
    if (category && category !== 'all') whereClause.category = category;
    if (condition && condition !== 'all') whereClause.condition = condition;
    if (status && status !== 'all') whereClause.status = status;

    const assets = await Asset.findAll({
      where: whereClause,
      include: [{ model: Room, as: 'room', attributes: ['id', 'name', 'building', 'department'] }],
      order: [['createdAt', 'DESC']],
    });
    res.json(assets);
  } catch (error) {
    res.status(500).json({ message: 'Gagal mengambil data aset', error: error.message });
  }
};

// @desc    Get single asset detail with histories
// @route   GET /api/assets/:id
// @access  Private
export const getAssetById = async (req, res) => {
  const { id } = req.params;

  try {
    const asset = await Asset.findByPk(id, {
      include: [
        { model: Room, as: 'room', attributes: ['id', 'name', 'building', 'department'] },
        { model: Repair, as: 'repairs', order: [['date', 'DESC']] },
        { model: Calibration, as: 'calibrations', order: [['calibrationDate', 'DESC']] },
        { model: Mutation, as: 'mutations', order: [['date', 'DESC']] },
      ],
    });

    if (!asset) {
      return res.status(404).json({ message: 'Aset tidak ditemukan' });
    }

    res.json(asset);
  } catch (error) {
    res.status(500).json({ message: 'Gagal mengambil detail aset', error: error.message });
  }
};

// @desc    Create new asset
// @route   POST /api/assets
// @access  Private
export const createAsset = async (req, res) => {
  try {
    console.log('[AssetController] req.body:', req.body);
    console.log('[AssetController] req.files:', req.files ? Object.keys(req.files) : 'none');

    let {
      id,
      name,
      category,
      room,
      serialNumber,
      price,
      condition,
      status,
      purchaseDate,
      warrantyEnd,
      vendor,
      description,
    } = req.body;

    // Handle automated ID generation if not provided
    if (!id) {
      const lastAsset = await Asset.findOne({
        order: [['id', 'DESC']],
      });
      let nextNum = 1;
      if (lastAsset && lastAsset.id.startsWith('AST-')) {
        const lastNum = parseInt(lastAsset.id.split('-')[1]);
        if (!isNaN(lastNum)) {
          nextNum = lastNum + 1;
        }
      }
      id = `AST-${String(nextNum).padStart(3, '0')}`;
    }

    // Handle file uploads ke Cloudinary (dari disk tmp, bukan RAM)
    let img = null;
    let manualBook = null;
    let invoice = null;
    if (req.files) {
      if (req.files['image'] && req.files['image'].length > 0) {
        const uploaded = await uploadFileToCloudinary(
          req.files['image'][0].path,
          'asetra/assets/images'
        );
        img = uploaded.url;
      }
      if (req.files['document'] && req.files['document'].length > 0) {
        const uploaded = await uploadFileToCloudinary(
          req.files['document'][0].path,
          'asetra/assets/documents'
        );
        manualBook = uploaded.url;
      }
      if (req.files['invoice'] && req.files['invoice'].length > 0) {
        const uploaded = await uploadFileToCloudinary(
          req.files['invoice'][0].path,
          'asetra/assets/invoices'
        );
        invoice = uploaded.url;
      }
    }

    const newAsset = await Asset.create({
      id,
      name,
      category: category || 'Alat Medis',
      roomId: room,   // 'room' di req.body berisi UUID dari ruangan yang dipilih di frontend
      serialNumber,
      price: parseFloat(price) || 0,
      condition: condition || 'Baik',
      status: status || 'Tersedia',
      purchaseDate: purchaseDate || null,
      warrantyEnd: warrantyEnd || null,
      img,
      manualBook,
      invoice,
      vendor,
      description,
    });

    await logActivity(req, {
      action: 'CREATE',
      entityName: 'Asset',
      entityId: newAsset.id,
      newValues: newAsset
    });

    res.status(201).json(newAsset);
  } catch (error) {
    console.error('[AssetController] Error creating asset:', error);
    if (error.errors) {
      error.errors.forEach(e => console.error(`  Field: ${e.path}, Value: ${e.value}, Message: ${e.message}`));
    }
    res.status(500).json({ message: `Gagal membuat aset baru: ${error.message}`, details: error.errors ? error.errors.map(e => e.message) : [] });
  }
};

// @desc    Update asset
// @route   PUT /api/assets/:id
// @access  Private
export const updateAsset = async (req, res) => {
  const { id } = req.params;

  try {
    const asset = await Asset.findByPk(id);

    if (!asset) {
      return res.status(404).json({ message: 'Aset tidak ditemukan' });
    }

    let {
      name,
      category,
      room,
      serialNumber,
      price,
      condition,
      status,
      purchaseDate,
      warrantyEnd,
      vendor,
      description,
    } = req.body;

    // Handle file uploads ke Cloudinary (dari disk tmp, bukan RAM)
    let img = asset.img;
    let manualBook = asset.manualBook;
    let invoice = asset.invoice;

    if (req.files) {
      if (req.files['image'] && req.files['image'].length > 0) {
        const uploaded = await uploadFileToCloudinary(
          req.files['image'][0].path,
          'asetra/assets/images'
        );
        img = uploaded.url;
      }
      if (req.files['document'] && req.files['document'].length > 0) {
        const uploaded = await uploadFileToCloudinary(
          req.files['document'][0].path,
          'asetra/assets/documents'
        );
        manualBook = uploaded.url;
      }
      if (req.files['invoice'] && req.files['invoice'].length > 0) {
        const uploaded = await uploadFileToCloudinary(
          req.files['invoice'][0].path,
          'asetra/assets/invoices'
        );
        invoice = uploaded.url;
      }
    }

    const oldValues = { ...asset.dataValues };

    await asset.update({
      name: name !== undefined ? name : asset.name,
      category: category !== undefined ? category : asset.category,
      roomId: room !== undefined ? room : asset.roomId,  // 'room' dari frontend = UUID roomId
      serialNumber: serialNumber !== undefined ? serialNumber : asset.serialNumber,
      price: price !== undefined ? parseFloat(price) : asset.price,
      condition: condition !== undefined ? condition : asset.condition,
      status: status !== undefined ? status : asset.status,
      purchaseDate: purchaseDate !== undefined ? purchaseDate : asset.purchaseDate,
      warrantyEnd: warrantyEnd !== undefined ? warrantyEnd : asset.warrantyEnd,
      img,
      manualBook,
      invoice,
      vendor: vendor !== undefined ? vendor : asset.vendor,
      description: description !== undefined ? description : asset.description,
    });

    await logActivity(req, {
      action: 'UPDATE',
      entityName: 'Asset',
      entityId: asset.id,
      oldValues: oldValues,
      newValues: asset
    });

    res.json(asset);
  } catch (error) {
    res.status(500).json({ message: 'Gagal memperbarui aset', error: error.message });
  }
};

// @desc    Delete asset
// @route   DELETE /api/assets/:id
// @access  Private
export const deleteAsset = async (req, res) => {
  const { id } = req.params;

  try {
    const asset = await Asset.findByPk(id);

    if (!asset) {
      return res.status(404).json({ message: 'Aset tidak ditemukan' });
    }

    const oldValues = { ...asset.dataValues };
    await asset.destroy();
    
    await logActivity(req, {
      action: 'DELETE',
      entityName: 'Asset',
      entityId: id,
      oldValues: oldValues
    });

    res.json({ message: 'Aset berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ message: 'Gagal menghapus aset', error: error.message });
  }
};
