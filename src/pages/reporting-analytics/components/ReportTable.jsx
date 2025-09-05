import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';

const ReportTable = ({ 
  data = [],
  columns = [],
  title = '',
  loading = false,
  onExport = () => {},
  onRowClick = () => {},
  className = ""
}) => {
  const [sortColumn, setSortColumn] = useState('');
  const [sortDirection, setSortDirection] = useState('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const handleSort = (columnKey) => {
    if (sortColumn === columnKey) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(columnKey);
      setSortDirection('asc');
    }
  };

  const sortedData = [...data]?.sort((a, b) => {
    if (!sortColumn) return 0;
    
    const aValue = a?.[sortColumn];
    const bValue = b?.[sortColumn];
    
    if (typeof aValue === 'number' && typeof bValue === 'number') {
      return sortDirection === 'asc' ? aValue - bValue : bValue - aValue;
    }
    
    const aStr = String(aValue)?.toLowerCase();
    const bStr = String(bValue)?.toLowerCase();
    
    if (sortDirection === 'asc') {
      return aStr?.localeCompare(bStr);
    } else {
      return bStr?.localeCompare(aStr);
    }
  });

  const totalPages = Math.ceil(sortedData?.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedData = sortedData?.slice(startIndex, startIndex + itemsPerPage);

  const renderCellValue = (value, column) => {
    if (column?.type === 'badge') {
      const badgeConfig = column?.badgeConfig?.[value] || { color: 'bg-muted text-muted-foreground', label: value };
      return (
        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${badgeConfig?.color}`}>
          {badgeConfig?.label}
        </span>
      );
    }
    
    if (column?.type === 'duration') {
      const hours = Math.floor(value / 60);
      const minutes = value % 60;
      return `${hours}h ${minutes}m`;
    }
    
    if (column?.type === 'currency') {
      return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })?.format(value);
    }
    
    if (column?.type === 'percentage') {
      return `${value}%`;
    }
    
    return value;
  };

  if (loading) {
    return (
      <div className={`bg-card border border-border rounded-lg shadow-soft ${className}`}>
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-48 h-6 bg-muted rounded animate-pulse" />
            <div className="w-24 h-8 bg-muted rounded animate-pulse" />
          </div>
          <div className="space-y-3">
            {[...Array(5)]?.map((_, index) => (
              <div key={index} className="flex space-x-4">
                {columns?.map((_, colIndex) => (
                  <div key={colIndex} className="flex-1 h-4 bg-muted rounded animate-pulse" />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-card border border-border rounded-lg shadow-soft ${className}`}>
      <div className="flex items-center justify-between p-6 border-b border-border">
        <h3 className="text-lg font-semibold text-foreground">{title}</h3>
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            iconName="Download"
            onClick={onExport}
          >
            Exporter
          </Button>
          <Button
            variant="ghost"
            size="icon"
          >
            <Icon name="MoreHorizontal" size={16} />
          </Button>
        </div>
      </div>
      {data?.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Icon name="FileText" size={48} className="text-muted-foreground opacity-50 mb-4" />
          <p className="text-muted-foreground">Aucune donnée disponible</p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr>
                  {columns?.map((column) => (
                    <th
                      key={column?.key}
                      className={`px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider ${
                        column?.sortable ? 'cursor-pointer hover:bg-muted' : ''
                      }`}
                      onClick={() => column?.sortable && handleSort(column?.key)}
                    >
                      <div className="flex items-center space-x-1">
                        <span>{column?.label}</span>
                        {column?.sortable && (
                          <Icon 
                            name={
                              sortColumn === column?.key 
                                ? sortDirection === 'asc' ? 'ChevronUp' : 'ChevronDown' :'ChevronsUpDown'
                            } 
                            size={14} 
                          />
                        )}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {paginatedData?.map((row, index) => (
                  <tr
                    key={index}
                    className="hover:bg-muted/50 cursor-pointer transition-micro"
                    onClick={() => onRowClick(row)}
                  >
                    {columns?.map((column) => (
                      <td key={column?.key} className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
                        {renderCellValue(row?.[column?.key], column)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-6 py-4 border-t border-border">
              <div className="text-sm text-muted-foreground">
                Affichage de {startIndex + 1} à {Math.min(startIndex + itemsPerPage, data?.length)} sur {data?.length} résultats
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  iconName="ChevronLeft"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(currentPage - 1)}
                >
                  Précédent
                </Button>
                <div className="flex items-center space-x-1">
                  {[...Array(totalPages)]?.map((_, index) => (
                    <Button
                      key={index}
                      variant={currentPage === index + 1 ? "default" : "ghost"}
                      size="sm"
                      onClick={() => setCurrentPage(index + 1)}
                      className="w-8 h-8"
                    >
                      {index + 1}
                    </Button>
                  ))}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  iconName="ChevronRight"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(currentPage + 1)}
                >
                  Suivant
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ReportTable;