// Google Sheets CSV Reader (No API Key Needed)
const sheetsAPI = (function() {
    let cachedData = null;
    let lastFetchTime = null;
    const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
    
    // Your CSV URLs
    const csvURLs = {
        transactions: "https://docs.google.com/spreadsheets/d/e/2PACX-1vTZZt5nioqGNCxHVb4BZynfFkxCM2UtWBgEFq-Gft0Es4Y23u84cTIHSnDWy3Wi1vOAl0org-GakbAT/pub?gid=302195719&single=true&output=csv",
        customers: "https://docs.google.com/spreadsheets/d/e/2PACX-1vTZZt5nioqGNCxHVb4BZynfFkxCM2UtWBgEFq-Gft0Es4Y23u84cTIHSnDWy3Wi1vOAl0org-GakbAT/pub?gid=1161555937&single=true&output=csv",
        loans: "https://docs.google.com/spreadsheets/d/e/2PACX-1vTZZt5nioqGNCxHVb4BZynfFkxCM2UtWBgEFq-Gft0Es4Y23u84cTIHSnDWy3Wi1vOAl0org-GakbAT/pub?gid=317818925&single=true&output=csv"
    };
    
    // Parse CSV line considering quoted values with commas
    function parseCSVLine(line) {
        const result = [];
        let inQuotes = false;
        let currentField = '';
        
        for (let i = 0; i < line.length; i++) {
            const char = line[i];
            const nextChar = line[i + 1];
            
            if (char === '"') {
                // Handle double quotes (escaped quotes)
                if (inQuotes && nextChar === '"') {
                    currentField += '"';
                    i++; // Skip next quote
                } else {
                    inQuotes = !inQuotes;
                }
            } else if (char === ',' && !inQuotes) {
                // End of field
                result.push(currentField);
                currentField = '';
            } else {
                currentField += char;
            }
        }
        
        // Add the last field
        result.push(currentField);
        return result;
    }
    
    // Convert CSV to JSON with proper parsing
    function csvToJSON(csvText) {
        if (!csvText || csvText.trim() === '') return [];
        
        const lines = csvText.split('\n').filter(line => line.trim() !== '');
        if (lines.length < 2) return [];
        
        // Parse headers
        const headers = parseCSVLine(lines[0]).map(header => 
            header.trim().replace(/"/g, '').toLowerCase().replace(/\s+/g, '_')
        );
        
        // Parse data rows
        const data = [];
        for (let i = 1; i < lines.length; i++) {
            if (!lines[i].trim()) continue;
            
            const values = parseCSVLine(lines[i]);
            const obj = {};
            
            headers.forEach((header, index) => {
                obj[header] = values[index] ? values[index].trim().replace(/"/g, '') : '';
            });
            
            data.push(obj);
        }
        
        return data;
    }
    
    // Fetch data from CSV URLs
    async function fetchData() {
        // Check cache
        if (cachedData && lastFetchTime && 
            (Date.now() - lastFetchTime) < CACHE_DURATION) {
            return cachedData;
        }
        
        try {
            console.log('Fetching data from Google Sheets CSV...');
            
            // Fetch all three CSV files
            const [transactionsData, customersData, loansData] = await Promise.all([
                csvURLs.transactions ? 
                    fetch(csvURLs.transactions).then(r => r.text()).then(csvToJSON) : 
                    Promise.resolve([]),
                csvURLs.customers ? 
                    fetch(csvURLs.customers).then(r => r.text()).then(csvToJSON) : 
                    Promise.resolve([]),
                csvURLs.loans ? 
                    fetch(csvURLs.loans).then(r => r.text()).then(csvToJSON) : 
                    Promise.resolve([])
            ]);
            
            cachedData = {
                transactions: transactionsData,
                customers: customersData,
                loans: loansData,
                lastUpdated: new Date()
            };
            
            lastFetchTime = Date.now();
            
            console.log('Data loaded successfully:', {
                transactions: transactionsData.length,
                customers: customersData.length,
                loans: loansData.length
            });
            
            return cachedData;
            
        } catch (error) {
            console.error('Error fetching CSV data:', error);
            
            // Return empty data structure if fetch fails
            return {
                transactions: [],
                customers: [],
                loans: [],
                lastUpdated: new Date()
            };
        }
    }
    
    // Get analytics data
    function getAnalytics(data) {
        const analytics = {
            // Transaction analytics
            totalTransactions: data.transactions.length,
            successfulTransactions: data.transactions.filter(t => t.transaction_status === 'success').length,
            failedTransactions: data.transactions.filter(t => t.transaction_status === 'failed').length,
            transactionSuccessRate: 0,
            
            // Customer analytics
            totalCustomers: data.customers.length,
            
            // Loan analytics
            totalLoans: data.loans.length,
            activeLoans: data.loans.filter(l => l.loan_status === 'Active').length,
            loanPortfolioValue: data.loans.reduce((sum, loan) => sum + parseFloat(loan.loan_amount || 0), 0),
            
            // Revenue analytics (simplified)
            totalTransactionValue: data.transactions
                .filter(t => t.transaction_status === 'success')
                .reduce((sum, t) => sum + parseFloat(t.amount || 0), 0),
            
            // Failure analysis
            failureReasons: {},
            channelPerformance: {},
            topFailedCustomers: []
        };
        
        // Calculate success rate
        analytics.transactionSuccessRate = analytics.totalTransactions > 0 
            ? (analytics.successfulTransactions / analytics.totalTransactions) * 100 
            : 0;
        
        // Analyze failure reasons
        data.transactions
            .filter(t => t.transaction_status === 'failed')
            .forEach(t => {
                const reason = t.failure_reason || 'Unknown';
                analytics.failureReasons[reason] = (analytics.failureReasons[reason] || 0) + 1;
            });
        
        // Analyze channel performance
        data.transactions.forEach(t => {
            const channel = t.channel || 'Unknown';
            if (!analytics.channelPerformance[channel]) {
                analytics.channelPerformance[channel] = { success: 0, fail: 0, total: 0 };
            }
            analytics.channelPerformance[channel].total++;
            if (t.transaction_status === 'success') {
                analytics.channelPerformance[channel].success++;
            } else {
                analytics.channelPerformance[channel].fail++;
            }
        });
        
        // Find customers with most failures
        const customerFailures = {};
        data.transactions
            .filter(t => t.transaction_status === 'failed')
            .forEach(t => {
                const customerId = t.customer_id;
                customerFailures[customerId] = (customerFailures[customerId] || 0) + 1;
            });
        
        analytics.topFailedCustomers = Object.entries(customerFailures)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10)
            .map(([customerId, count]) => ({ customerId, count }));
        
        return analytics;
    }
    
    // Get customer details
    function getCustomerDetails(customerId, data) {
        const customer = data.customers.find(c => c.customer_id === customerId);
        if (!customer) return null;
        
        const customerTransactions = data.transactions.filter(t => t.customer_id === customerId);
        const customerLoans = data.loans.filter(l => l.customer_id === customerId);
        
        return {
            ...customer,
            transactions: customerTransactions,
            loans: customerLoans,
            totalTransactions: customerTransactions.length,
            failedTransactions: customerTransactions.filter(t => t.transaction_status === 'failed').length,
            totalLoanAmount: customerLoans.reduce((sum, loan) => sum + parseFloat(loan.loan_amount || 0), 0)
        };
    }
    
    // Search customers
    function searchCustomers(query, data) {
        if (!data || !query) return [];
        
        const searchTerm = query.toLowerCase();
        return data.customers.filter(customer => {
            return (
                (customer.first_name && customer.first_name.toLowerCase().includes(searchTerm)) ||
                (customer.last_name && customer.last_name.toLowerCase().includes(searchTerm)) ||
                (customer.email && customer.email.toLowerCase().includes(searchTerm)) ||
                (customer.phone_number && customer.phone_number.includes(searchTerm)) ||
                (customer.account_number && customer.account_number.includes(searchTerm))
            );
        }).slice(0, 20);
    }
    
    return {
        // Public methods
        getData: fetchData,
        getAnalytics: function() {
            return fetchData().then(getAnalytics);
        },
        getCustomerDetails: function(customerId) {
            return fetchData().then(data => getCustomerDetails(customerId, data));
        },
        searchCustomers: function(query) {
            return fetchData().then(data => searchCustomers(query, data));
        },
        refreshCache: function() {
            cachedData = null;
            lastFetchTime = null;
            return fetchData();
        },
        
        // Helper to update URLs
        updateURLs: function(newURLs) {
            Object.assign(csvURLs, newURLs);
            cachedData = null; // Clear cache
        },
        
        // For debugging
        getCurrentData: function() {
            return cachedData;
        }
    };
})();