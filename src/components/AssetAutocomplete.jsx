// Input autocomplete cari aset
import React, { useState, useEffect, useRef } from 'react';
import { api } from '../services/api';

const AssetAutocomplete = ({ value, onChange, placeholder, className, required, name }) => {
  const [assets, setAssets] = useState([]);
  const [filteredAssets, setFilteredAssets] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    // Fetch all assets once when component mounts
    const fetchAssets = async () => {
      try {
        const res = await api.get('/assets');
        setAssets(res);
      } catch (err) {
        console.error("Failed to fetch assets for autocomplete", err);
      }
    };
    fetchAssets();
  }, []);

  useEffect(() => {
    // Filter assets when value changes or field is focused
    if (isOpen) {
      const lowerVal = (value || '').toLowerCase();
      // Require at least 1 character to show suggestions
      if (lowerVal.length > 0) {
        const filtered = assets.filter(a => 
          a.id.toLowerCase().includes(lowerVal) || 
          a.name.toLowerCase().includes(lowerVal)
        );
        setFilteredAssets(filtered.slice(0, 8)); // show top 8 suggestions
      } else {
        setFilteredAssets([]);
      }
    } else {
      setFilteredAssets([]);
    }
  }, [value, assets, isOpen]);

  useEffect(() => {
    // Handle click outside to close dropdown
    function handleClickOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative w-full" ref={wrapperRef}>
      {/* Input pencarian aset */}
      <input
        type="text"
        name={name}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setIsOpen(true);
        }}
        onFocus={() => setIsOpen(true)}
        className={className || "w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main transition-all focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)]"}
        placeholder={placeholder || "Ketik ID atau Nama Aset"}
        required={required}
        autoComplete="off"
      />
      
      {/* Dropdown hasil autocomplete */}
      {isOpen && filteredAssets.length > 0 && (
        <ul className="absolute z-[100] w-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md shadow-lg max-h-60 overflow-y-auto">
          {filteredAssets.map((asset) => (
            <li 
              key={asset.id}
              className="px-4 py-2 hover:bg-orange-50 dark:hover:bg-gray-700 cursor-pointer flex flex-col border-b border-gray-100 dark:border-gray-700 last:border-0"
              onClick={() => {
                onChange(asset.id);
                setIsOpen(false);
              }}
            >
              <span className="font-semibold text-sm text-gray-800 dark:text-gray-200">{asset.id}</span>
              <span className="text-xs text-gray-500 dark:text-gray-400">{asset.name}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default AssetAutocomplete;
