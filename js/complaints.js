// Complaints Management Module
const complaints = (function() {
    const STORAGE_KEY = 'mfb_complaints';
    let complaints = [];
    
    return {
        // Initialize complaints
        init: function() {
            this.loadComplaints();
        },
        
        // Load complaints from localStorage
        loadComplaints: function() {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (stored) {
                complaints = JSON.parse(stored);
                this.updateComplaintsList();
                this.updateComplaintBadge();
            }
        },
        
        // Save complaints to localStorage
        saveComplaints: function() {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(complaints));
            this.updateComplaintBadge();
        },
        
        // Show complaint modal
        showComplaintModal: function() {
            const modal = new bootstrap.Modal(document.getElementById('complaintModal'));
            modal.show();
        },
        
        // Save new complaint
        saveComplaint: function() {
            const customerInput = document.getElementById('complaintCustomer').value;
            const type = document.getElementById('complaintType').value;
            const priority = document.getElementById('complaintPriority').value;
            const details = document.getElementById('complaintDetails').value;
            const assignedTo = document.getElementById('assignedTo').value;
            
            if (!customerInput || !details.trim()) {
                alert('Please fill in customer information and complaint details');
                return;
            }
            
            const newComplaint = {
                id: 'CMP' + Date.now(),
                customer: customerInput,
                type: type,
                priority: priority,
                details: details,
                assignedTo: assignedTo || 'Unassigned',
                status: 'pending',
                createdAt: new Date().toISOString(),
                createdBy: sessionStorage.getItem('mfb_user') || 'Unknown'
            };
            
            complaints.unshift(newComplaint);
            this.saveComplaints();
            this.updateComplaintsList();
            
            // Reset form
            document.getElementById('complaintCustomer').value = '';
            document.getElementById('complaintDetails').value = '';
            document.getElementById('assignedTo').value = '';
            
            // Close modal
            const modal = bootstrap.Modal.getInstance(document.getElementById('complaintModal'));
            modal.hide();
            
            app.showToast('Complaint logged successfully', 'success');
        },
        
        // Update complaints list display
        updateComplaintsList: function(filter = 'all') {
            const listDiv = document.getElementById('complaintsList');
            if (!listDiv) return;
            
            let filteredComplaints = complaints;
            if (filter !== 'all') {
                filteredComplaints = complaints.filter(c => c.status === filter);
            }
            
            if (filteredComplaints.length === 0) {
                listDiv.innerHTML = `
                    <div class="text-center text-muted p-4">
                        <i class="fas fa-inbox fa-3x mb-3"></i>
                        <p>No complaints found</p>
                    </div>
                `;
                return;
            }
            
            listDiv.innerHTML = filteredComplaints.map(complaint => `
                <div class="complaint-item complaint-${complaint.status}">
                    <div class="d-flex justify-content-between align-items-start mb-2">
                        <div>
                            <h6 class="mb-1">${this.getComplaintTypeLabel(complaint.type)}</h6>
                            <small class="text-muted">
                                <i class="fas fa-user me-1"></i>${complaint.customer}
                                <i class="fas fa-clock ms-3 me-1"></i>${new Date(complaint.createdAt).toLocaleDateString()}
                            </small>
                        </div>
                        <div>
                            <span class="badge bg-${this.getPriorityColor(complaint.priority)} me-2">
                                ${complaint.priority.toUpperCase()}
                            </span>
                            <span class="badge bg-${this.getStatusColor(complaint.status)}">
                                ${complaint.status.replace('-', ' ').toUpperCase()}
                            </span>
                        </div>
                    </div>
                    <p class="mb-2">${complaint.details}</p>
                    <div class="d-flex justify-content-between align-items-center">
                        <small>
                            <i class="fas fa-user-tie me-1"></i>Assigned to: ${complaint.assignedTo}
                            <i class="fas fa-user-edit ms-3 me-1"></i>Logged by: ${complaint.createdBy}
                        </small>
                        <div>
                            ${complaint.status === 'pending' ? `
                                <button class="btn btn-sm btn-outline-success me-1" onclick="complaints.updateStatus('${complaint.id}', 'in-progress')">
                                    <i class="fas fa-play"></i> Start
                                </button>
                            ` : ''}
                            ${complaint.status === 'in-progress' ? `
                                <button class="btn btn-sm btn-outline-success me-1" onclick="complaints.updateStatus('${complaint.id}', 'resolved')">
                                    <i class="fas fa-check"></i> Resolve
                                </button>
                            ` : ''}
                            <button class="btn btn-sm btn-outline-danger" onclick="complaints.deleteComplaint('${complaint.id}')">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                </div>
            `).join('');
        },
        
        // Update complaint status
        updateStatus: function(complaintId, newStatus) {
            const complaint = complaints.find(c => c.id === complaintId);
            if (complaint) {
                complaint.status = newStatus;
                if (newStatus === 'resolved') {
                    complaint.resolvedAt = new Date().toISOString();
                    complaint.resolvedBy = sessionStorage.getItem('mfb_user') || 'Unknown';
                }
                this.saveComplaints();
                this.updateComplaintsList();
                app.showToast('Complaint status updated', 'success');
            }
        },
        
        // Delete complaint
        deleteComplaint: function(complaintId) {
            if (confirm('Are you sure you want to delete this complaint?')) {
                complaints = complaints.filter(c => c.id !== complaintId);
                this.saveComplaints();
                this.updateComplaintsList();
                app.showToast('Complaint deleted', 'success');
            }
        },
        
        // Filter complaints
        filterComplaints: function(filter) {
            this.updateComplaintsList(filter);
        },
        
        // Update complaint badge
        updateComplaintBadge: function() {
            const badge = document.getElementById('complaintBadge');
            if (badge) {
                const pendingCount = complaints.filter(c => c.status === 'pending').length;
                badge.textContent = pendingCount;
                badge.style.display = pendingCount > 0 ? 'inline' : 'none';
            }
        },
        
        // Export complaints to CSV
        exportComplaints: function() {
            if (complaints.length === 0) {
                alert('No complaints to export');
                return;
            }
            
            let csvContent = "data:text/csv;charset=utf-8,";
            csvContent += "ID,Customer,Type,Priority,Status,Details,Assigned To,Created At,Created By,Resolved At,Resolved By\n";
            
            complaints.forEach(complaint => {
                const row = [
                    complaint.id,
                    complaint.customer,
                    complaint.type,
                    complaint.priority,
                    complaint.status,
                    complaint.details.replace(/"/g, '""'),
                    complaint.assignedTo,
                    complaint.createdAt,
                    complaint.createdBy,
                    complaint.resolvedAt || '',
                    complaint.resolvedBy || ''
                ].map(field => `"${field}"`).join(",");
                csvContent += row + "\n";
            });
            
            const encodedUri = encodeURI(csvContent);
            const link = document.createElement("a");
            link.setAttribute("href", encodedUri);
            link.setAttribute("download", `complaints_${new Date().toISOString().split('T')[0]}.csv`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            app.showToast('Complaints exported successfully', 'success');
        },
        
        // Helper functions
        getComplaintTypeLabel: function(type) {
            const labels = {
                'transaction': 'Transaction Failed',
                'account': 'Account Access Issue',
                'loan': 'Loan Related',
                'technical': 'Technical Problem',
                'service': 'Poor Service',
                'fraud': 'Fraud/Suspicious Activity',
                'other': 'Other Complaint'
            };
            return labels[type] || type;
        },
        
        getPriorityColor: function(priority) {
            const colors = {
                'urgent': 'danger',
                'high': 'warning',
                'medium': 'info',
                'low': 'secondary'
            };
            return colors[priority] || 'secondary';
        },
        
        getStatusColor: function(status) {
            const colors = {
                'pending': 'warning',
                'in-progress': 'info',
                'resolved': 'success',
                'escalated': 'danger'
            };
            return colors[status] || 'secondary';
        }
    };
})();