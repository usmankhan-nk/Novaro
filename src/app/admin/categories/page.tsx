'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  FolderTree,
  PlusCircle,
  Edit2,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  X,
  Save,
  Layers,
  ArrowUpRight,
} from 'lucide-react';
import { Category } from '@/types/category';
import { CategoryService } from '@/services/category-service';
import {
  StorageService,
  isCloudPersistence,
  uploadCloudImage,
} from '@/services/storage-service';
import { slugify, formatDate } from '@/lib/utils';
import { useModalDismiss } from '@/hooks/useModalDismiss';

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  // Form fields
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');

  // Deletion state
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [imageUploading, setImageUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const handleCategoryModalBackdrop = useModalDismiss(isModalOpen, () => setIsModalOpen(false));
  const handleDeleteModalBackdrop = useModalDismiss(Boolean(categoryToDelete), () => setCategoryToDelete(null));

  useEffect(() => {
    const load = () => {
      setCategories(CategoryService.getAll());
    };
    load();
    const unsub = CategoryService.subscribe(load);
    return () => unsub();
  }, []);

  const openAddModal = () => {
    setEditingCategory(null);
    setName('');
    setSlug('');
    setDescription('');
    setImage('https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=800&q=80');
    setStatus('active');
    setFormError(null);
    setImageError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (cat: Category) => {
    setEditingCategory(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description);
    setImage(cat.image);
    setStatus(cat.status);
    setFormError(null);
    setImageError(null);
    setIsModalOpen(true);
  };

  const handleNameChange = (val: string) => {
    setName(val);
    if (!editingCategory) {
      setSlug(slugify(val));
    }
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImageError(null);
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
    if (!allowedTypes.includes(file.type)) {
      setImageError('Use a JPG, PNG, WEBP, or AVIF image.');
      return;
    }
    if (file.size <= 0 || file.size > 5 * 1024 * 1024) {
      setImageError('The cover image must be between 1 byte and 5MB.');
      return;
    }

    setImageUploading(true);
    try {
      if (isCloudPersistence()) {
        const uploaded = await uploadCloudImage(file);
        setImage(uploaded.secureUrl);
      } else {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        const id = `category-${Date.now().toString(36)}`;
        setImage(await StorageService.saveImageBlob(id, dataUrl));
      }
    } catch (error) {
      setImageError(error instanceof Error ? error.message : 'Could not upload the cover image.');
    } finally {
      setImageUploading(false);
      event.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSaving(true);
    setFormError(null);
    try {
      if (editingCategory) {
        await CategoryService.update(editingCategory.id, {
          name: name.trim(),
          slug: slug.trim() || slugify(name),
          description: description.trim(),
          image: image.trim(),
          status,
        });
        setFeedback(`Category "${name}" updated successfully.`);
      } else {
        await CategoryService.create({
          name: name.trim(),
          slug: slug.trim() || slugify(name),
          description: description.trim(),
          image: image.trim(),
          status,
        });
        setFeedback(`Category "${name}" created successfully.`);
      }
      setIsModalOpen(false);
      setTimeout(() => setFeedback(null), 3000);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Could not save the category.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!categoryToDelete) return;
    setDeleteError(null);
    setIsDeleting(true);
    try {
      const result = await CategoryService.delete(categoryToDelete.id);
      if (!result.success) {
        setDeleteError(result.reason || 'Could not delete category');
        return;
      }
      setFeedback(`Category "${categoryToDelete.name}" deleted.`);
      setCategoryToDelete(null);
      setTimeout(() => setFeedback(null), 3000);
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Could not delete category');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">
            Category <span className="text-metallic">Management</span>
          </h1>
          <p className="text-xs text-novaro-silver/80 mt-1">
            Organize footwear collections and synchronize navigation taxonomy.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="px-4 py-2.5 rounded-xl bg-white hover:bg-novaro-silver text-black font-bold text-xs uppercase tracking-wider transition-all shadow-glow-sm flex items-center space-x-2 self-start sm:self-auto"
        >
          <PlusCircle className="w-4 h-4" />
          <span>New Category</span>
        </button>
      </div>

      {feedback && (
        <div className="p-3.5 bg-emerald-950/80 border border-emerald-500/40 rounded-2xl flex items-center space-x-2.5 text-xs text-emerald-300">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {formError && (
        <div className="p-3.5 bg-red-950/80 border border-red-500/40 rounded-2xl flex items-center space-x-2.5 text-xs text-red-300">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      {/* Categories Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {categories.map((cat) => {
          const productCount = CategoryService.getProductsCount(cat.id, cat.name);
          return (
            <div
              key={cat.id}
              className="rounded-2xl bg-novaro-charcoal/80 border border-novaro-border hover:border-novaro-silver/40 transition-all overflow-hidden shadow-xl flex flex-col justify-between"
            >
              {/* Image Preview */}
              <div className="relative aspect-video w-full bg-novaro-darkgrey">
                <Image
                  src={cat.image || 'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=800&q=80'}
                  alt={cat.name}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-novaro-charcoal via-transparent to-transparent opacity-80" />

                <div className="absolute top-3 left-3 flex gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider border ${
                      cat.status === 'active'
                        ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300'
                        : 'bg-novaro-darkgrey border-novaro-border text-novaro-muted'
                    }`}
                  >
                    {cat.status}
                  </span>
                </div>

                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs font-mono">
                  <span className="text-white font-bold bg-black/70 px-2 py-0.5 rounded border border-novaro-border">
                    {productCount} assigned design{productCount === 1 ? '' : 's'}
                  </span>
                </div>
              </div>

              {/* Info & Details */}
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <h3 className="text-base font-bold text-white uppercase tracking-tight">
                    {cat.name}
                  </h3>
                  <span className="text-[10px] font-mono text-novaro-muted block mt-0.5">
                    Slug: /{cat.slug}
                  </span>
                  <p className="text-xs text-novaro-silver/80 mt-2 line-clamp-2 leading-relaxed">
                    {cat.description}
                  </p>
                </div>

                {/* Actions */}
                <div className="pt-3 border-t border-novaro-border/60 flex items-center justify-between">
                  <span className="text-[10px] font-mono text-novaro-muted">
                    ID: {cat.id}
                  </span>

                  <div className="flex items-center space-x-2">
                    <Link
                      href={`/categories?category=${encodeURIComponent(cat.slug)}`}
                      target="_blank"
                      className="p-2 rounded-lg border border-novaro-border hover:border-novaro-silver text-novaro-silver hover:text-white transition-colors"
                      title="View Products in Category"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                    <button
                      onClick={() => openEditModal(cat)}
                      className="p-2 rounded-lg border border-novaro-border hover:border-novaro-silver text-novaro-silver hover:text-white transition-colors"
                      title="Edit Category"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        setCategoryToDelete(cat);
                        setDeleteError(null);
                      }}
                      className="p-2 rounded-lg border border-novaro-border hover:border-red-500 text-novaro-muted hover:text-red-400 transition-colors"
                      title="Delete Category"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Category Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={handleCategoryModalBackdrop}
        >
          <div className="bg-novaro-charcoal border border-novaro-border rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-novaro-border">
              <h3 className="text-lg font-bold uppercase text-white tracking-tight">
                {editingCategory ? 'Edit Category' : 'Create Category'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-novaro-muted hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">
                  Category Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Leather Boots"
                  className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">
                  URL Slug *
                </label>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="leather-boots"
                  className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">
                  Cover Image URL
                </label>
                <input
                  type="url"
                  required
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">
                  {imageUploading ? 'Uploading Cover Image...' : 'Upload Cover Image (JPG, PNG, WebP, AVIF up to 5MB)'}
                </label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={(event) => void handleImageUpload(event)}
                  disabled={imageUploading}
                  className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2 text-xs text-white file:mr-3 file:rounded-lg file:border-0 file:bg-novaro-darkgrey file:px-3 file:py-1 file:text-white disabled:opacity-50"
                />
                {imageError && <p className="text-[11px] text-red-400">{imageError}</p>}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the footwear styles grouped in this capsule..."
                  className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl p-3 text-xs text-white resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'active' | 'inactive')}
                  className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-3 py-2 text-xs text-white"
                >
                  <option value="active">Active (Visible)</option>
                  <option value="inactive">Inactive (Hidden)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-novaro-border">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="py-3 rounded-xl border border-novaro-border text-xs uppercase font-mono font-bold text-novaro-silver hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving || imageUploading}
                  className="py-3 rounded-xl bg-white hover:bg-novaro-silver text-black text-xs uppercase font-mono font-bold transition-all shadow-glow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSaving ? 'Saving...' : 'Save Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal Dialog */}
      {categoryToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={handleDeleteModalBackdrop}
        >
          <div className="bg-novaro-charcoal border border-novaro-border rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-full bg-red-950/80 border border-red-500/40 flex items-center justify-center text-red-400 mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="text-center space-y-2">
              <h3 className="text-lg font-bold text-white uppercase tracking-tight">
                Delete Category
              </h3>
              <p className="text-xs text-novaro-silver/80 leading-relaxed">
                Attempting to delete <strong className="text-white">{categoryToDelete.name}</strong>.
              </p>
            </div>

            {deleteError && (
              <div className="p-3 bg-red-950/70 border border-red-500/40 rounded-xl text-xs text-red-300 leading-normal">
                {deleteError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCategoryToDelete(null)}
                className="py-3 rounded-xl border border-novaro-border hover:border-novaro-silver text-xs uppercase font-mono font-bold text-novaro-silver hover:text-white"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => void handleDelete()}
                disabled={isDeleting}
                className="py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs uppercase font-mono font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isDeleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
